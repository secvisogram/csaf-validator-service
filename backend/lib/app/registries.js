import * as schemaTests20 from '@secvisogram/csaf-validator-lib/schemaTests.js'
import * as mandatoryTests20 from '@secvisogram/csaf-validator-lib/mandatoryTests.js'
import * as optionalTests20 from '@secvisogram/csaf-validator-lib/optionalTests.js'
import * as informativeTests20 from '@secvisogram/csaf-validator-lib/informativeTests.js'
import * as basic20 from '@secvisogram/csaf-validator-lib/basic.js'
import * as extended20 from '@secvisogram/csaf-validator-lib/extended.js'
import * as full20 from '@secvisogram/csaf-validator-lib/full.js'
import validateStrict20 from '@secvisogram/csaf-validator-lib/validateStrict.js'
import * as schemaTests21 from '@secvisogram/csaf-validator-lib/csaf_2_1/schemaTests.js'
import * as mandatoryTests21 from '@secvisogram/csaf-validator-lib/csaf_2_1/mandatoryTests.js'
import * as recommendedTests21 from '@secvisogram/csaf-validator-lib/csaf_2_1/recommendedTests.js'
import * as informativeTests21 from '@secvisogram/csaf-validator-lib/csaf_2_1/informativeTests.js'
import * as basic21 from '@secvisogram/csaf-validator-lib/csaf_2_1/basic.js'
import * as extended21 from '@secvisogram/csaf-validator-lib/csaf_2_1/extended.js'
import * as full21 from '@secvisogram/csaf-validator-lib/csaf_2_1/full.js'
import * as externalRequestFree21 from '@secvisogram/csaf-validator-lib/csaf_2_1/externalRequestFree.js'
import * as nonExternalRequestFree21 from '@secvisogram/csaf-validator-lib/csaf_2_1/nonExternalRequestFree.js'
import validateStrict21 from '@secvisogram/csaf-validator-lib/csaf_2_1/validateStrict.js'

/** @typedef {Parameters<typeof validateStrict20>[0][number]} DocumentTest */

/**
 * Everything the service needs to validate documents of one CSAF version.
 * Test names such as `mandatoryTest_6_1_1` exist in several versions, so every
 * version needs its own lookup tables.
 *
 * @typedef {object} CsafVersionSupport
 * @property {Record<string, DocumentTest | undefined>} testsByName
 * @property {Record<string, DocumentTest[] | undefined>} presetsByName
 * @property {(tests: DocumentTest[], document: any) => Promise<any>} validateStrict
 * @property {Array<{ name: string, preset: string }>} testList
 *   Every test with the single preset it belongs to, as shown by GET /tests
 */

/**
 * @param {Record<string, Record<string, any>>} testModulesByPreset
 * @returns {CsafVersionSupport['testList']}
 */
function listTestsWithPreset(testModulesByPreset) {
  return Object.entries(testModulesByPreset).flatMap(([preset, testModule]) =>
    Object.keys(testModule).map((name) => ({ name, preset }))
  )
}

/**
 * @param {Record<string, Record<string, any>>} testModulesByPreset
 * @returns {CsafVersionSupport['testsByName']}
 */
function indexTestsByName(testModulesByPreset) {
  return Object.fromEntries(
    Object.values(testModulesByPreset).flatMap((testModule) =>
      Object.entries(testModule)
    )
  )
}

/**
 * @param {Record<string, Record<string, any>>} testModulesByPreset
 * @returns {Record<string, DocumentTest[]>}
 */
function presetsFromModules(testModulesByPreset) {
  return Object.fromEntries(
    Object.entries(testModulesByPreset).map(([preset, testModule]) => [
      preset,
      Object.values(testModule),
    ])
  )
}

const testModules20 = {
  schema: schemaTests20,
  mandatory: mandatoryTests20,
  optional: optionalTests20,
  informative: informativeTests20,
}

const testModules21 = {
  schema: schemaTests21,
  mandatory: mandatoryTests21,
  recommended: recommendedTests21,
  informative: informativeTests21,
}

/** @type {CsafVersionSupport} */
const csaf20 = {
  testsByName: indexTestsByName(testModules20),
  presetsByName: {
    ...presetsFromModules(testModules20),
    basic: Object.values(basic20),
    extended: Object.values(extended20),
    full: Object.values(full20),
  },
  validateStrict: validateStrict20,
  testList: listTestsWithPreset(testModules20),
}

/** @type {CsafVersionSupport} */
const csaf21 = {
  testsByName: indexTestsByName(testModules21),
  presetsByName: {
    ...presetsFromModules(testModules21),
    basic: Object.values(basic21),
    extended: Object.values(extended21),
    full: Object.values(full21),
    externalRequestFree: Object.values(externalRequestFree21),
    nonExternalRequestFree: Object.values(nonExternalRequestFree21),
  },
  validateStrict: validateStrict21,
  // externalRequestFree and nonExternalRequestFree combine tests of several
  // presets, so they cannot be named as "the preset" of a single test here
  testList: listTestsWithPreset(testModules21),
}

// prettier-ignore
export const supportByCsafVersion = {
  '2.0': csaf20,
  '2.1': csaf21,
}

/** @typedef {keyof typeof supportByCsafVersion} CsafVersion */

export const csafVersions = /** @type {CsafVersion[]} */ (
  Object.keys(supportByCsafVersion)
)

const fallbackCsafVersion = /** @type {CsafVersion} */ ('2.0')

/**
 * Picks the CSAF version from `document.csaf_version`. Only the exact string of
 * a supported version counts; anything else is validated as 2.0, whose schema
 * test reports an invalid `csaf_version`. Accepts any JSON value.
 *
 * @param {unknown} submittedJson the request's `document` property
 * @returns {CsafVersion}
 */
export function detectCsafVersion(submittedJson) {
  const csafDocument = /** @type {any} */ (submittedJson)?.document
  if (typeof csafDocument !== 'object' || csafDocument === null) {
    return fallbackCsafVersion
  }
  return (
    csafVersions.find((version) => version === csafDocument.csaf_version) ??
    fallbackCsafVersion
  )
}
