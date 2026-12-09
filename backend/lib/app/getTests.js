import { csafVersions, supportByCsafVersion } from './registries.js'

const swaggerInfo = {
  description:
    'This endpoint is intended to be used to discover all available tests. For each tests it lists the name as well as the preset the test belongs to. Use the `version` query parameter to select the CSAF version (default `2.0`). The composite 2.1 presets `externalRequestFree` and `nonExternalRequestFree` are not listed because they group tests from several atomic presets. CSAF 2.1 is experimental.',
  summary: 'Retrieve all tests.',
}

/** @type {import('ajv').JSONSchemaType<import('./getTests/types.js').CsafVersionQuery>} */
const csafVersionQuerySchema = {
  type: 'object',
  properties: {
    version: {
      type: 'string',
      enum: csafVersions,
      default: '2.0',
      nullable: true,
      description: 'The CSAF version (not `document.version`).',
    },
  },
}

/**
 * @type {import('ajv').JSONSchemaType<import('./getTests/types.js').ResponseBody>}
 */
const responseSchema = {
  type: 'array',
  items: {
    type: 'object',
    required: ['name', 'preset'],
    properties: {
      name: { type: 'string' },
      preset: { type: 'string' },
    },
  },
}

const badRequestSchema = {
  type: 'object',
  description: 'The `version` query parameter is not a supported CSAF version.',
  required: ['statusCode', 'error', 'message'],
  properties: {
    statusCode: { type: 'number', enum: [400] },
    error: { type: 'string' },
    message: { type: 'string' },
  },
}

/**
 * @param {import('fastify').FastifyInstance} fastify
 */
export default async function (fastify) {
  fastify.get(
    '/api/v1/tests',
    {
      schema: {
        ...swaggerInfo,
        querystring: csafVersionQuerySchema,
        response: {
          200: responseSchema,
          400: badRequestSchema,
        },
      },
    },

    /**
     * @returns {Promise<import('./getTests/types.js').ResponseBody>}
     */
    async (request) => {
      const { version = '2.0' } =
        /** @type {import('./getTests/types.js').CsafVersionQuery} */ (
          request.query
        )
      return supportByCsafVersion[version].testList
    }
  )
}
