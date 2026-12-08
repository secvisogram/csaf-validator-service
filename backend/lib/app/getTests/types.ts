export type CsafVersionQuery = {
  /** The CSAF version, default `2.0` */
  version?: import('../registries.js').CsafVersion
}

export type ResponseBody = Array<{
  name: string
  preset: string
}>
