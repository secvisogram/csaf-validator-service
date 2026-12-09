import { expect } from 'chai'
import { Agent, request, setGlobalDispatcher } from 'undici'
import * as schemaTests from '@secvisogram/csaf-validator-lib/schemaTests.js'
import * as mandatoryTests from '@secvisogram/csaf-validator-lib/mandatoryTests.js'
import * as optionalTests from '@secvisogram/csaf-validator-lib/optionalTests.js'
import * as informativeTests from '@secvisogram/csaf-validator-lib/informativeTests.js'
import * as basic from '@secvisogram/csaf-validator-lib/basic.js'
import * as extended from '@secvisogram/csaf-validator-lib/extended.js'
import * as full from '@secvisogram/csaf-validator-lib/full.js'
import validate from '@secvisogram/csaf-validator-lib/validate.js'
import * as schemaTests21 from '@secvisogram/csaf-validator-lib/csaf_2_1/schemaTests.js'
import * as mandatoryTests21 from '@secvisogram/csaf-validator-lib/csaf_2_1/mandatoryTests.js'
import * as recommendedTests21 from '@secvisogram/csaf-validator-lib/csaf_2_1/recommendedTests.js'
import * as informativeTests21 from '@secvisogram/csaf-validator-lib/csaf_2_1/informativeTests.js'
import * as basic21 from '@secvisogram/csaf-validator-lib/csaf_2_1/basic.js'
import * as extended21 from '@secvisogram/csaf-validator-lib/csaf_2_1/extended.js'
import * as full21 from '@secvisogram/csaf-validator-lib/csaf_2_1/full.js'
import * as externalRequestFree21 from '@secvisogram/csaf-validator-lib/csaf_2_1/externalRequestFree.js'
import * as nonExternalRequestFree21 from '@secvisogram/csaf-validator-lib/csaf_2_1/nonExternalRequestFree.js'
import { getConfig } from './shared/configData.js'
import {
  getValidSampleDocuments,
  getValidSampleDocuments21,
} from './shared/sampleDocumentsData.js'
import { detectCsafVersion } from '../lib/app/registries.js'
import { getValidSampleDocuments } from './shared/sampleDocumentsData.js'

const agent = new Agent({
  keepAliveTimeout: 10,
  keepAliveMaxTimeout: 10,
})

setGlobalDispatcher(agent)

/** @type {Record<string, Parameters<typeof validate>[0][number]>} */
const tests = Object.fromEntries(
  /** @type {Array<[string, any]>} */ (Object.entries(schemaTests))
    .concat(Object.entries(mandatoryTests))
    .concat(Object.entries(optionalTests))
    .concat(Object.entries(informativeTests))
)

/** @type {Record<string, Parameters<typeof validate>[0]>} */
const presets = {
  schema: Object.values(schemaTests),
  mandatory: Object.values(mandatoryTests),
  optional: Object.values(optionalTests),
  informative: Object.values(informativeTests),
  basic: Object.values(basic),
  extended: Object.values(extended),
  full: Object.values(full),
}

/** @type {Record<string, Parameters<typeof validate>[0][number]>} */
const tests21 = Object.fromEntries(
  /** @type {Array<[string, any]>} */ (Object.entries(schemaTests21))
    .concat(Object.entries(mandatoryTests21))
    .concat(Object.entries(recommendedTests21))
    .concat(Object.entries(informativeTests21))
)

/** @type {Record<string, Parameters<typeof validate>[0]>} */
const presets21 = {
  schema: Object.values(schemaTests21),
  mandatory: Object.values(mandatoryTests21),
  recommended: Object.values(recommendedTests21),
  informative: Object.values(informativeTests21),
  basic: Object.values(basic21),
  extended: Object.values(extended21),
  full: Object.values(full21),
  externalRequestFree: Object.values(externalRequestFree21),
  nonExternalRequestFree: Object.values(nonExternalRequestFree21),
}

const testsOnlyInNonExternalRequestFree = [
  'recommendedTest_6_2_55',
  'informativeTest_6_3_6',
  'informativeTest_6_3_7',
  'informativeTest_6_3_24',
]

describe('API', function () {
  describe('GET /api/v1/tests', function () {
    it('returns a list of all available tests alongside their preset', async function () {
      const res = await request(
        'http://localhost:' + getConfig().port + '/api/v1/tests'
      )
      const body = await res.body.json()

      expect(res.statusCode).to.equal(200)
      expect(body).to.deep.equal(
        Object.keys(schemaTests)
          .map((t) => ({ name: t, preset: 'schema' }))
          .concat(
            Object.keys(mandatoryTests).map((t) => ({
              name: t,
              preset: 'mandatory',
            }))
          )
          .concat(
            Object.keys(optionalTests).map((t) => ({
              name: t,
              preset: 'optional',
            }))
          )
          .concat(
            Object.keys(informativeTests).map((t) => ({
              name: t,
              preset: 'informative',
            }))
          )
      )
    })
  })

  describe('OPTIONS /api/v1/tests', function () {
    it('returns valid CORS information', async function () {
      const res = await request(
        'http://localhost:' + getConfig().port + '/api/v1/tests',
        {
          method: 'OPTIONS',
          headers: {
            Origin: 'http://localhost',
            'Access-Control-Request-Method': 'GET',
            'Access-Control-Request-Headers': 'content-type',
          },
        }
      )
      expect(res.statusCode).to.equal(204)
    })
  })

  describe('OPTIONS /api/v1/validate', function () {
    it('returns valid CORS information', async function () {
      const res = await request(
        'http://localhost:' + getConfig().port + '/api/v1/validate',
        {
          method: 'OPTIONS',
          headers: {
            Origin: 'http://localhost',
            'Access-Control-Request-Method': 'POST',
            'Access-Control-Request-Headers': 'content-type',
          },
        }
      )
      expect(res.statusCode).to.equal(204)
    })
  })

  describe('POST /api/v1/validate', function () {
    describe('documents can be checked using presets and single tests', function () {
      for (let i = 0; i < getValidSampleDocuments().length; ++i) {
        const doc = getValidSampleDocuments()[i]

        it(`valid document #${i + 1}`, async function () {
          const requestBody = JSON.stringify({
            tests: [
              { type: 'test', name: 'mandatoryTest_6_1_1' },
              { type: 'preset', name: 'optional' },
            ],
            document: doc,
          })
          const res = await request(
            'http://localhost:' + getConfig().port + '/api/v1/validate',
            {
              method: 'POST',
              body: requestBody,
              headers: {
                'content-length': Buffer.byteLength(requestBody).toString(),
                'content-type': 'application/json',
              },
            }
          )
          const body = await res.body.json()

          expect(res.statusCode).to.equal(200)
          expect(body).to.deep.equal({
            tests: [
              {
                name: 'mandatoryTest_6_1_1',
                errors: [],
                warnings: [],
                infos: [],
                isValid: true,
              },
              ...Object.keys(optionalTests).map((name) => ({
                name,
                errors: [],
                warnings: [],
                infos: [],
                isValid: true,
              })),
            ],
            isValid: true,
            csafVersion: '2.0',
          })
        })
      }
    })

    describe('can execute all tests independently', function () {
      for (const [name, test] of Object.entries(tests)) {
        it(`test=${name}`, async function () {
          const doc = {}
          const requestBody = JSON.stringify({
            tests: [{ type: 'test', name }],
            document: doc,
          })
          const res = await request(
            'http://localhost:' + getConfig().port + '/api/v1/validate',
            {
              method: 'POST',
              body: requestBody,
              headers: {
                'content-length': Buffer.byteLength(requestBody).toString(),
                'content-type': 'application/json',
              },
            }
          )
          const body = await res.body.json()

          expect(res.statusCode).to.equal(200)
          const result = await validate([test], doc)
          expect(body).to.deep.equal({
            csafVersion: '2.0',
            ...result,
            tests: result.tests.map((t) => ({
              ...t,
              errors: t.errors.map((e) => ({
                instancePath: e.instancePath,
                message: e.message,
              })),
            })),
          })
        })
      }
    })

    describe('can execute all presets independently', function () {
      for (const [name, preset] of Object.entries(presets)) {
        it(`preset=${name}`, async function () {
          const doc = {}
          const requestBody = JSON.stringify({
            tests: [{ type: 'preset', name }],
            document: doc,
          })
          const res = await request(
            'http://localhost:' + getConfig().port + '/api/v1/validate',
            {
              method: 'POST',
              body: requestBody,
              headers: {
                'content-length': Buffer.byteLength(requestBody).toString(),
                'content-type': 'application/json',
              },
            }
          )
          const body = await res.body.json()

          expect(res.statusCode).to.equal(200)
          const result = await validate(preset, doc)
          expect(body).to.deep.equal({
            csafVersion: '2.0',
            ...result,
            tests: result.tests.map((t) => ({
              ...t,
              errors: t.errors.map((e) => ({
                instancePath: e.instancePath,
                message: e.message,
              })),
            })),
          })
        })
      }
    })

    describe('tests are only executed once', function () {
      for (let i = 0; i < getValidSampleDocuments().length; ++i) {
        const doc = getValidSampleDocuments()[i]

        it(`valid document #${i + 1}`, async function () {
          const requestBody = JSON.stringify({
            tests: [
              { type: 'test', name: 'mandatoryTest_6_1_1' },
              { type: 'test', name: 'mandatoryTest_6_1_1' },
            ],
            document: doc,
          })
          const res = await request(
            'http://localhost:' + getConfig().port + '/api/v1/validate',
            {
              method: 'POST',
              body: requestBody,
              headers: {
                'content-length': Buffer.byteLength(requestBody).toString(),
                'content-type': 'application/json',
              },
            }
          )
          const body = await res.body.json()

          expect(res.statusCode).to.equal(200)
          expect(body).to.deep.equal({
            tests: [
              {
                name: 'mandatoryTest_6_1_1',
                errors: [],
                warnings: [],
                infos: [],
                isValid: true,
              },
            ],
            isValid: true,
            csafVersion: '2.0',
          })
        })
      }
    })
  })

  describe('POST /api/v1/validate CSAF version detection', function () {
    /**
     * @param {unknown} document
     * @param {Array<{ type: 'test' | 'preset'; name: string }>} requestedTests
     */
    async function postValidate(document, requestedTests) {
      const requestBody = JSON.stringify({ tests: requestedTests, document })
      const res = await request(
        'http://localhost:' + getConfig().port + '/api/v1/validate',
        {
          method: 'POST',
          body: requestBody,
          headers: {
            'content-length': Buffer.byteLength(requestBody).toString(),
            'content-type': 'application/json',
          },
        }
      )
      return {
        status: res.statusCode,
        body: /** @type {any} */ (await res.body.json()),
      }
    }

    const schemaPreset = [
      { type: /** @type {const} */ ('preset'), name: 'schema' },
    ]

    /** @type {Array<[string, unknown, string]>} */
    const documentsAndExpectedVersions = [
      ['csaf_version "2.1"', { document: { csaf_version: '2.1' } }, '2.1'],
      ['csaf_version "2.0"', { document: { csaf_version: '2.0' } }, '2.0'],
      ['no document', {}, '2.0'],
      ['no csaf_version', { document: {} }, '2.0'],
      ['numeric csaf_version', { document: { csaf_version: 2.1 } }, '2.0'],
      ['csaf_version "2.2"', { document: { csaf_version: '2.2' } }, '2.0'],
      ['csaf_version "3.0"', { document: { csaf_version: '3.0' } }, '2.0'],
      ['csaf_version "foo"', { document: { csaf_version: 'foo' } }, '2.0'],
      ['csaf_version "2.1.0"', { document: { csaf_version: '2.1.0' } }, '2.0'],
      ['null document', { document: null }, '2.0'],
      ['array document', { document: [{ csaf_version: '2.1' }] }, '2.0'],
      ['string document', { document: '2.1' }, '2.0'],
      ['number document', { document: 2.1 }, '2.0'],
      ['null document.document', { document: { document: null } }, '2.0'],
      ['array document.document', { document: { document: ['2.1'] } }, '2.0'],
      ['string document.document', { document: { document: '2.1' } }, '2.0'],
      ['number document.document', { document: { document: 2.1 } }, '2.0'],
      ['array csaf_version', { document: { csaf_version: ['2.1'] } }, '2.0'],
      ['object csaf_version', { document: { csaf_version: {} } }, '2.0'],
    ]
    for (const [
      label,
      document,
      expectedVersion,
    ] of documentsAndExpectedVersions) {
      it(`reports csafVersion ${expectedVersion} for ${label}`, async function () {
        const { status, body } = await postValidate(document, schemaPreset)
        expect(status).to.equal(200)
        expect(body.csafVersion).to.equal(expectedVersion)
      })
    }

    it('runs the CSAF 2.1 tests on a 2.1 document', async function () {
      const { body } = await postValidate(
        { document: { csaf_version: '2.1' } },
        [{ type: 'preset', name: 'recommended' }]
      )
      expect(body.tests.map((/** @type {any} */ t) => t.name)).to.deep.equal(
        Object.keys(recommendedTests21)
      )
    })

    const csaf21Document = { document: { csaf_version: '2.1' } }

    it('runs a 2.1 test only once when requested twice', async function () {
      const { status, body } = await postValidate(csaf21Document, [
        { type: 'test', name: 'mandatoryTest_6_1_1' },
        { type: 'test', name: 'mandatoryTest_6_1_1' },
        { type: 'preset', name: 'mandatory' },
      ])
      expect(status).to.equal(200)
      const names = body.tests.map((/** @type {any} */ t) => t.name)
      expect(names).to.deep.equal(Object.keys(mandatoryTests21))
    })
    const csaf20Document = { document: { csaf_version: '2.0' } }

    it('rejects an unavailable preset with 400', async function () {
      const { status, body } = await postValidate(csaf21Document, [
        { type: 'preset', name: 'optional' },
      ])
      expect(status).to.equal(400)
      expect(body).to.deep.equal({
        statusCode: 400,
        error: 'Bad Request',
        message: "Preset 'optional' is not available for CSAF version 2.1",
      })
    })

    it('rejects an unavailable test with 400', async function () {
      const { status, body } = await postValidate(csaf21Document, [
        { type: 'test', name: 'optionalTest_6_2_1' },
      ])
      expect(status).to.equal(400)
      expect(body.message).to.equal(
        "Test 'optionalTest_6_2_1' is not available for CSAF version 2.1"
      )
    })

    for (const name of [
      'recommended',
      'externalRequestFree',
      'nonExternalRequestFree',
    ]) {
      it(`rejects the 2.1-only preset ${name} on a 2.0 document`, async function () {
        const { status, body } = await postValidate(csaf20Document, [
          { type: 'preset', name },
        ])
        expect(status).to.equal(400)
        expect(body.message).to.equal(
          `Preset '${name}' is not available for CSAF version 2.0`
        )
      })
    }

    it('names every offending name and rejects mixed requests as a whole', async function () {
      const { status, body } = await postValidate(csaf20Document, [
        { type: 'test', name: 'mandatoryTest_6_1_1' },
        { type: 'test', name: 'recommendedTest_6_2_55' },
        { type: 'preset', name: 'externalRequestFree' },
        { type: 'preset', name: 'nonExternalRequestFree' },
      ])
      expect(status).to.equal(400)
      expect(body.message).to.equal(
        "Test 'recommendedTest_6_2_55' is not available for CSAF version 2.0; " +
          "Presets 'externalRequestFree', 'nonExternalRequestFree' are not available for CSAF version 2.0"
      )
    })

    describe('with a CSAF 2.1 document', function () {
      const sampleDocument21 = getValidSampleDocuments21()[0]
      // The spell check tests in these presets need a hunspell dictionary for
      // the document language, so they run on a document without `lang`.
      const minimalDocument21 = { document: { csaf_version: '2.1' } }

      for (const presetName of ['schema', 'mandatory']) {
        it(`valid sample passes the ${presetName} preset`, async function () {
          const { status, body } = await postValidate(sampleDocument21, [
            { type: 'preset', name: presetName },
          ])
          expect(status).to.equal(200)
          expect(body.csafVersion).to.equal('2.1')
          expect(body.isValid).to.equal(true)
        })
      }

      it('runs 2.1 recommended tests for the recommended preset', async function () {
        const { body } = await postValidate(sampleDocument21, [
          { type: 'preset', name: 'recommended' },
        ])
        const names = body.tests.map((/** @type {any} */ t) => t.name)
        expect(names).to.not.be.empty
        expect(
          names.every((/** @type {string} */ n) =>
            n.startsWith('recommendedTest_')
          )
        ).to.equal(true)
      })

      it('externalRequestFree runs without the request-based tests', async function () {
        const { status, body } = await postValidate(minimalDocument21, [
          { type: 'preset', name: 'externalRequestFree' },
        ])
        expect(status).to.equal(200)
        const names = body.tests.map((/** @type {any} */ t) => t.name)
        expect(names).to.not.be.empty
        for (const excluded of testsOnlyInNonExternalRequestFree) {
          expect(names).to.not.include(excluded)
        }
      })

      it('nonExternalRequestFree runs only the request-based tests', async function () {
        const { status, body } = await postValidate(minimalDocument21, [
          { type: 'preset', name: 'nonExternalRequestFree' },
        ])
        expect(status).to.equal(200)
        const names = body.tests.map((/** @type {any} */ t) => t.name)
        expect(names).to.not.be.empty
        for (const name of names) {
          expect(testsOnlyInNonExternalRequestFree).to.include(name)
        }
      })

      for (const [name, test] of Object.entries(tests21)) {
        it(`test=${name} matches the library`, async function () {
          const doc = { document: { csaf_version: '2.1' } }
          const { status, body } = await postValidate(doc, [
            { type: 'test', name },
          ])
          expect(status).to.equal(200)
          const result = await validate([test], doc)
          expect(body).to.deep.equal({
            csafVersion: '2.1',
            ...result,
            tests: result.tests.map((t) => ({
              ...t,
              errors: t.errors.map((e) => ({
                instancePath: e.instancePath,
                message: e.message,
              })),
            })),
          })
        })
      }

      for (const [name, preset] of Object.entries(presets21)) {
        it(`preset=${name} matches the library`, async function () {
          const doc = { document: { csaf_version: '2.1' } }
          const { status, body } = await postValidate(doc, [
            { type: 'preset', name },
          ])
          expect(status).to.equal(200)
          const result = await validate(preset, doc)
          expect(body).to.deep.equal({
            csafVersion: '2.1',
            ...result,
            tests: result.tests.map((t) => ({
              ...t,
              errors: t.errors.map((e) => ({
                instancePath: e.instancePath,
                message: e.message,
              })),
            })),
          })
        })
      }
    })

    it('rejects a test that only exists in CSAF 2.1 on a 2.0 document', async function () {
      const { status, body } = await postValidate(csaf20Document, [
        { type: 'test', name: 'recommendedTest_6_2_55' },
      ])
      expect(status).to.equal(400)
      expect(body.message).to.equal(
        "Test 'recommendedTest_6_2_55' is not available for CSAF version 2.0"
      )
    })

    it('rejects names unknown in both versions through the schema', async function () {
      const { status } = await postValidate(csaf21Document, [
        { type: 'test', name: 'doesNotExist' },
      ])
      expect(status).to.equal(400)
    })
  })

  describe('GET /api/v1/tests?version=', function () {
    /** @param {string} query */
    async function getTests(query) {
      const res = await request(
        'http://localhost:' + getConfig().port + '/api/v1/tests' + query
      )
      return {
        status: res.statusCode,
        body: /** @type {any} */ (await res.body.json()),
      }
    }

    it('defaults to 2.0', async function () {
      const withoutVersion = await getTests('')
      const explicitVersion = await getTests('?version=2.0')
      expect(explicitVersion.status).to.equal(200)
      expect(explicitVersion.body).to.deep.equal(withoutVersion.body)
    })

    it('lists the 2.1 tests with atomic presets only', async function () {
      const { status, body } = await getTests('?version=2.1')
      expect(status).to.equal(200)
      expect(body).to.deep.equal(
        Object.keys(schemaTests21)
          .map((name) => ({ name, preset: 'schema' }))
          .concat(
            Object.keys(mandatoryTests21).map((name) => ({
              name,
              preset: 'mandatory',
            })),
            Object.keys(recommendedTests21).map((name) => ({
              name,
              preset: 'recommended',
            })),
            Object.keys(informativeTests21).map((name) => ({
              name,
              preset: 'informative',
            }))
          )
      )
      const presetNames = new Set(body.map((/** @type {any} */ t) => t.preset))
      expect(presetNames).to.deep.equal(
        new Set(['schema', 'mandatory', 'recommended', 'informative'])
      )
    })

    for (const invalidVersion of ['2.2', '3.0', 'foo', '', '2.1.0']) {
      it(`returns 400 for version=${JSON.stringify(
        invalidVersion
      )}`, async function () {
        const { status, body } = await getTests('?version=' + invalidVersion)
        expect(status).to.equal(400)
        expect(body.statusCode).to.equal(400)
        expect(body.error).to.equal('Bad Request')
        expect(body.message).to.be.a('string')
      })
    }
  })

  describe('POST /api/v1/validate CSAF version detection', function () {
    /**
     * @param {unknown} document
     * @param {Array<{ type: 'test' | 'preset'; name: string }>} requestedTests
     */
    async function postValidate(document, requestedTests) {
      const requestBody = JSON.stringify({ tests: requestedTests, document })
      const res = await request(
        'http://localhost:' + getConfig().port + '/api/v1/validate',
        {
          method: 'POST',
          body: requestBody,
          headers: {
            'content-length': Buffer.byteLength(requestBody).toString(),
            'content-type': 'application/json',
          },
        }
      )
      return {
        status: res.statusCode,
        body: /** @type {any} */ (await res.body.json()),
      }
    }

    const schemaPreset = [
      { type: /** @type {const} */ ('preset'), name: 'schema' },
    ]

    /** @type {Array<[string, unknown, string]>} */
    const documentsAndExpectedVersions = [
      ['csaf_version "2.1"', { document: { csaf_version: '2.1' } }, '2.1'],
      ['csaf_version "2.0"', { document: { csaf_version: '2.0' } }, '2.0'],
      ['no document', {}, '2.0'],
      ['no csaf_version', { document: {} }, '2.0'],
      ['numeric csaf_version', { document: { csaf_version: 2.1 } }, '2.0'],
      ['csaf_version "2.2"', { document: { csaf_version: '2.2' } }, '2.0'],
      ['csaf_version "3.0"', { document: { csaf_version: '3.0' } }, '2.0'],
      ['csaf_version "foo"', { document: { csaf_version: 'foo' } }, '2.0'],
      ['csaf_version "2.1.0"', { document: { csaf_version: '2.1.0' } }, '2.0'],
      ['null document property', { document: null }, '2.0'],
      [
        'array document property',
        { document: [{ csaf_version: '2.1' }] },
        '2.0',
      ],
      ['string document property', { document: '2.1' }, '2.0'],
      ['number document property', { document: 2.1 }, '2.0'],
      ['null document.document', { document: { document: null } }, '2.0'],
      ['array document.document', { document: { document: ['2.1'] } }, '2.0'],
      ['string document.document', { document: { document: '2.1' } }, '2.0'],
      ['number document.document', { document: { document: 2.1 } }, '2.0'],
      ['array csaf_version', { document: { csaf_version: ['2.1'] } }, '2.0'],
      ['object csaf_version', { document: { csaf_version: {} } }, '2.0'],
    ]
    for (const [
      label,
      document,
      expectedVersion,
    ] of documentsAndExpectedVersions) {
      it(`reports csafVersion ${expectedVersion} for ${label}`, async function () {
        const { status, body } = await postValidate(document, schemaPreset)
        expect(status).to.equal(200)
        expect(body.csafVersion).to.equal(expectedVersion)
      })
    }

    for (const [label, document, expectedVersion] of [
      ...documentsAndExpectedVersions,
      ['null', null, '2.0'],
      ['array', [], '2.0'],
      ['string', '2.1', '2.0'],
      ['number', 2.1, '2.0'],
      ['boolean', true, '2.0'],
      ['undefined', undefined, '2.0'],
    ]) {
      it(`detectCsafVersion returns ${expectedVersion} for ${label}`, function () {
        expect(detectCsafVersion(document)).to.equal(expectedVersion)
      })
    }

    it('runs the CSAF 2.1 tests on a 2.1 document', async function () {
      const { body } = await postValidate(
        { document: { csaf_version: '2.1' } },
        [{ type: 'preset', name: 'recommended' }]
      )
      expect(body.tests.map((/** @type {any} */ t) => t.name)).to.deep.equal(
        Object.keys(recommendedTests21)
      )
    })

    const csaf21Document = { document: { csaf_version: '2.1' } }

    it('runs a 2.1 test only once when requested twice', async function () {
      const { status, body } = await postValidate(csaf21Document, [
        { type: 'test', name: 'mandatoryTest_6_1_1' },
        { type: 'test', name: 'mandatoryTest_6_1_1' },
        { type: 'preset', name: 'mandatory' },
      ])
      expect(status).to.equal(200)
      const names = body.tests.map((/** @type {any} */ t) => t.name)
      expect(names).to.deep.equal(Object.keys(mandatoryTests21))
    })
    const csaf20Document = { document: { csaf_version: '2.0' } }

    it('rejects an unavailable preset with 400', async function () {
      const { status, body } = await postValidate(csaf21Document, [
        { type: 'preset', name: 'optional' },
      ])
      expect(status).to.equal(400)
      expect(body).to.deep.equal({
        statusCode: 400,
        error: 'Bad Request',
        message: "Preset 'optional' is not available for CSAF version 2.1",
      })
    })

    it('rejects an unavailable test with 400', async function () {
      const { status, body } = await postValidate(csaf21Document, [
        { type: 'test', name: 'optionalTest_6_2_1' },
      ])
      expect(status).to.equal(400)
      expect(body.message).to.equal(
        "Test 'optionalTest_6_2_1' is not available for CSAF version 2.1"
      )
    })

    it('names a repeated unavailable name only once', async function () {
      const { status, body } = await postValidate(csaf21Document, [
        { type: 'test', name: 'optionalTest_6_2_1' },
        { type: 'test', name: 'optionalTest_6_2_1' },
      ])
      expect(status).to.equal(400)
      expect(body.message).to.equal(
        "Test 'optionalTest_6_2_1' is not available for CSAF version 2.1"
      )
    })

    for (const name of [
      'recommended',
      'externalRequestFree',
      'nonExternalRequestFree',
    ]) {
      it(`rejects the 2.1-only preset ${name} on a 2.0 document`, async function () {
        const { status, body } = await postValidate(csaf20Document, [
          { type: 'preset', name },
        ])
        expect(status).to.equal(400)
        expect(body.message).to.equal(
          `Preset '${name}' is not available for CSAF version 2.0`
        )
      })
    }

    it('names every offending name and rejects mixed requests as a whole', async function () {
      const { status, body } = await postValidate(csaf20Document, [
        { type: 'test', name: 'mandatoryTest_6_1_1' },
        { type: 'test', name: 'recommendedTest_6_2_55' },
        { type: 'preset', name: 'externalRequestFree' },
        { type: 'preset', name: 'nonExternalRequestFree' },
      ])
      expect(status).to.equal(400)
      expect(body.message).to.equal(
        "Test 'recommendedTest_6_2_55' is not available for CSAF version 2.0; " +
          "Presets 'externalRequestFree', 'nonExternalRequestFree' are not available for CSAF version 2.0"
      )
    })

    it('rejects names unknown in both versions through the schema', async function () {
      const { status } = await postValidate(csaf21Document, [
        { type: 'test', name: 'doesNotExist' },
      ])
      expect(status).to.equal(400)
    })
  })

  describe('GET /api/v1/tests?version=', function () {
    /** @param {string} query */
    async function getTests(query) {
      const res = await request(
        'http://localhost:' + getConfig().port + '/api/v1/tests' + query
      )
      return {
        status: res.statusCode,
        body: /** @type {any} */ (await res.body.json()),
      }
    }

    it('defaults to 2.0', async function () {
      const withoutVersion = await getTests('')
      const explicitVersion = await getTests('?version=2.0')
      expect(explicitVersion.status).to.equal(200)
      expect(explicitVersion.body).to.deep.equal(withoutVersion.body)
    })

    it('lists the 2.1 tests with atomic presets only', async function () {
      const { status, body } = await getTests('?version=2.1')
      expect(status).to.equal(200)
      expect(body).to.deep.equal(
        Object.keys(schemaTests21)
          .map((name) => ({ name, preset: 'schema' }))
          .concat(
            Object.keys(mandatoryTests21).map((name) => ({
              name,
              preset: 'mandatory',
            })),
            Object.keys(recommendedTests21).map((name) => ({
              name,
              preset: 'recommended',
            })),
            Object.keys(informativeTests21).map((name) => ({
              name,
              preset: 'informative',
            }))
          )
      )
      const presetNames = new Set(body.map((/** @type {any} */ t) => t.preset))
      expect(presetNames).to.deep.equal(
        new Set(['schema', 'mandatory', 'recommended', 'informative'])
      )
    })

    for (const invalidVersion of ['2.2', '3.0', 'foo', '', '2.1.0']) {
      it(`returns 400 for version=${JSON.stringify(
        invalidVersion
      )}`, async function () {
        const { status, body } = await getTests('?version=' + invalidVersion)
        expect(status).to.equal(400)
        expect(body.statusCode).to.equal(400)
        expect(body.error).to.equal('Bad Request')
        expect(body.message).to.be.a('string')
      })
    }
  })
})
