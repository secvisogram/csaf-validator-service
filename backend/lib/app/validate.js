import {
  csafVersions,
  detectCsafVersion,
  supportByCsafVersion,
} from './registries.js'

const testNamesOfAnyVersion = [
  ...new Set(
    csafVersions.flatMap((version) =>
      Object.keys(supportByCsafVersion[version].testsByName)
    )
  ),
]

const presetNamesOfAnyVersion = [
  ...new Set(
    csafVersions.flatMap((version) =>
      Object.keys(supportByCsafVersion[version].presetsByName)
    )
  ),
]

const swaggerInfo = {
  description: `This endpoint validates a CSAF document against a selected set of tests. \
In the 'tests' array, provide at least one entry. Each entry runs either a single named test (type 'test') or a named preset (type 'preset') that expands to a fixed group of tests. \
Duplicate tests resulting from overlapping entries are automatically removed.

**CSAF version:** The version is read from the submitted CSAF document at the JSON pointer \`/document/csaf_version\` (the \`csaf_version\` of the \`document\` object inside the request's \`document\`). Exactly \`"2.1"\` validates against the CSAF 2.1 tests; anything else (missing, \`"2.2"\`, \`"2.1.0"\`, non-strings, ...) is validated against the CSAF 2.0 tests, whose schema test reports an invalid \`csaf_version\`. There is no way to force a version. The version actually used is returned as \`csafVersion\`. Requesting a test or preset that does not exist in the detected version results in HTTP 400.

**Available presets and their contents:**
- \`schema\` – \`csaf_2_0\` and \`csaf_2_0_strict\` (JSON Schema validation; strict variant disallows additional properties)
- \`mandatory\` – all mandatory tests (section 6.1)
- \`optional\` – all optional tests (section 6.2)
- \`informative\` – all informative tests (section 6.3)
- \`basic\` – \`csaf_2_0_strict\` (JSON Schema validation: strict variant disallows additional properties) plus all mandatory tests (test 6.1.8 is already covered by the schema test and is excluded)
- \`extended\` – everything in \`basic\` plus all optional tests
- \`full\` – everything in \`extended\` plus all informative tests

**CSAF 2.1 presets (experimental):** \`schema\`, \`mandatory\`, \`recommended\` (2.1 name of the optional tests), \`informative\`, \`basic\`, \`extended\`, \`full\`, \`externalRequestFree\` (\`basic\` plus the recommended and informative tests except 6.2.55, 6.3.6, 6.3.7 and 6.3.24) and \`nonExternalRequestFree\` (only those four tests). \`optional\` exists for CSAF 2.0 only; \`recommended\`, \`externalRequestFree\` and \`nonExternalRequestFree\` exist for CSAF 2.1 only. The two request-based presets contain only the tests the csaf-validator-lib implements. See the [known gaps](https://github.com/secvisogram/csaf-validator-lib#known-issues) of the library.

Use \`GET /api/v1/tests\` to retrieve a list of all individual test names and the atomic preset each belongs to.`,
  summary: 'Validate document.',
}

/** @type {import('ajv').JSONSchemaType<import('./validate/types.js').RequestBody>} */
const requestBodySchema = {
  type: 'object',
  required: ['document', 'tests'],
  examples: [
    {
      tests: [{ name: 'full', type: 'preset' }],
      document: { document: { category: 'csaf_base', csaf_version: '2.0' } },
    },
  ],
  properties: {
    tests: {
      type: 'array',
      items: {
        oneOf: [
          {
            type: 'object',
            required: ['name', 'type'],
            properties: {
              name: { type: 'string', enum: testNamesOfAnyVersion },
              type: { type: 'string', enum: ['test'] },
            },
          },
          {
            type: 'object',
            required: ['name', 'type'],
            properties: {
              name: { type: 'string', enum: presetNamesOfAnyVersion },
              type: { type: 'string', enum: ['preset'] },
            },
          },
        ],
      },
    },
    document: {
      type: 'object',
      additionalProperties: true,
      properties: {},
    },
  },
}

const badRequestSchema = {
  type: 'object',
  description:
    'A requested test or preset does not exist in the CSAF version detected from the document.',
  required: ['statusCode', 'error', 'message'],
  properties: {
    statusCode: { type: 'number', enum: [400] },
    error: { type: 'string' },
    message: { type: 'string' },
  },
}

/** @type {import('ajv').JSONSchemaType<import('./validate/types.js').ResponseBody>} */
const responseSchema = {
  type: 'object',
  required: ['csafVersion', 'isValid', 'tests'],
  properties: {
    csafVersion: {
      type: 'string',
      enum: csafVersions,
      description:
        'The CSAF version the document was validated against. Documents without a supported `csaf_version` are validated as `2.0`.',
    },
    isValid: {
      type: 'boolean',
      description:
        'The logical AND of all per-test `isValid` flags. Only `false` when at least one test produced errors (i.e. a schema validation or mandatory test, section 6.1, failed). A document that only triggers optional warnings (section 6.2) or informative findings (section 6.3) will still return `isValid: true`.',
    },
    tests: {
      type: 'array',
      items: {
        type: 'object',
        required: ['errors', 'infos', 'isValid', 'name', 'warnings'],
        properties: {
          errors: {
            type: 'array',
            description:
              'Errors produced by this test (schema validation or mandatory tests, section 6.1). A non-empty array sets `isValid` to `false` for this test. `message` may be absent for low-level schema errors.',
            items: {
              type: 'object',
              required: ['instancePath'],
              properties: {
                instancePath: { type: 'string' },
                message: { type: 'string', nullable: true },
              },
            },
          },
          warnings: {
            type: 'array',
            description:
              'Warnings produced by this test (typically optional tests, section 6.2). Does not affect `isValid`.',
            items: {
              type: 'object',
              required: ['instancePath', 'message'],
              properties: {
                instancePath: { type: 'string' },
                message: { type: 'string' },
              },
            },
          },
          infos: {
            type: 'array',
            description:
              'Informational findings produced by this test (informative tests, section 6.3). Does not affect `isValid`.',
            items: {
              type: 'object',
              required: ['instancePath', 'message'],
              properties: {
                instancePath: { type: 'string' },
                message: { type: 'string' },
              },
            },
          },
          isValid: {
            type: 'boolean',
            description:
              'Whether this individual test passed. Only `false` when the test produced errors. Optional tests (section 6.2) and informative tests (section 6.3) never produce errors, so their `isValid` is always `true`.',
          },
          name: { type: 'string' },
        },
      },
    },
  },
}

/**
 * @param {import('fastify').FastifyInstance} fastify
 */
export default async function (fastify) {
  fastify.post(
    '/api/v1/validate',
    {
      schema: {
        ...swaggerInfo,
        body: requestBodySchema,
        response: {
          200: responseSchema,
          400: badRequestSchema,
        },
      },
    },

    /**
     * @returns {Promise<import('./validate/types.js').ResponseBody | import('./validate/types.js').ErrorBody>}
     */
    async (request, reply) => {
      const requestBody =
        /** @type {import('./validate/types.js').RequestBody} */ (request.body)

      const csafVersion = detectCsafVersion(requestBody.document)
      const { testsByName, presetsByName, validateStrict } =
        supportByCsafVersion[csafVersion]

      const unavailableTests = requestBody.tests.filter(
        (requested) => requested.type === 'test' && !testsByName[requested.name]
      )
      const unavailablePresets = requestBody.tests.filter(
        (requested) =>
          requested.type === 'preset' && !presetsByName[requested.name]
      )
      const unavailableMessages = [
        { kind: 'Test', unavailable: unavailableTests },
        { kind: 'Preset', unavailable: unavailablePresets },
      ]
        .filter(({ unavailable }) => unavailable.length > 0)
        .map(({ kind, unavailable }) => {
          const uniqueNames = [...new Set(unavailable.map(({ name }) => name))]
          const names = uniqueNames.map((name) => `'${name}'`).join(', ')
          const verb = uniqueNames.length === 1 ? 'is' : 'are'
          return `${kind}${
            uniqueNames.length === 1 ? '' : 's'
          } ${names} ${verb} not available for CSAF version ${csafVersion}`
        })
      if (unavailableMessages.length > 0) {
        return reply.code(400).send({
          statusCode: 400,
          error: 'Bad Request',
          message: unavailableMessages.join('; '),
        })
      }

      const validationResult = await validateStrict(
        requestBody.tests
          .flatMap((requested) =>
            requested.type === 'preset'
              ? presetsByName[requested.name] ?? []
              : [testsByName[requested.name]].filter(
                  /** @returns {test is import('./registries.js').DocumentTest} */
                  (test) => Boolean(test)
                )
          )

          // Filter duplicated tests
          .filter(
            (test, i, array) =>
              array.findIndex((a) => a.name === test.name) === i
          ),
        requestBody.document
      )
      return { csafVersion, ...validationResult }
    }
  )
}
