import { C, PROTOCOL_PARAMETERS_DEFAULT } from "lucid-cardano"
import { decode as decodeCbor } from 'cbor-x'

export class LucidProviderFrontend {

  constructor(url) {
    this.url = url
    this.nextId = 0
    this.queue = {}
  }

  async init() {
    return new Promise(resolve => {
      this.sock = new WebSocket(this.url)
      this.sock.onopen = () => {
        console.log("Provider connected")
        resolve()
      }
      this.sock.onerror = err => {
        console.log("Provider error: " + err.message)
      }
      this.sock.onmessage = async msg => {
        const obj = JSON.parse(msg.data)
        if (this.queue[obj.id] !== undefined) {
          if (obj.error !== undefined) {
            const err = JSON.parse(obj.error)
            console.error("Error: " + err.message)
            if (err.data !== undefined) {
              console.error(JSON.stringify(err.data, null, 2))
            }
            await this.queue[obj.id](obj.error)
          } else {
            await this.queue[obj.id](obj.result)
            delete this.queue[obj.id]
          }
        }
      }
    })
  }

  async query(obj) {
    obj.jsonrpc = "2.0"
    obj.id = this.nextId++
    this.sock.send(JSON.stringify(obj))
    return new Promise(resolve => {
      this.queue[obj.id] = resolve
    })
  }

  getProtocolParameters() {
    return PROTOCOL_PARAMETERS_DEFAULT
  }

  async waitBlock() {
    await this.query({
      method: "waitBlock"
    })
  }

  async getUtxos(addressOrCredential) {
    if (typeof addressOrCredential === "string") {
      const obj = await this.query({
        method: "getUtxos",
        params: {
          address: addressOrCredential
        }
      })
      //console.log(JSON.stringify(obj, null, 2))
      return obj
    } else {
      const credentialBech32NotAKey = addressOrCredential.type === "Key"
        ? C.Ed25519KeyHash.from_hex(addressOrCredential.hash).to_bech32("addr_test") :
        C.ScriptHash.from_hex(addressOrCredential.hash).to_bech32("addr_test")
      const obj = await this.query({
        method: "getUtxos",
        params: {
          credential: credentialBech32NotAKey
        }
      })
      //console.log(JSON.stringify(obj, null, 2))
      return obj
    }
  }

  async getUtxosWithUnit(addressOrCredential, unit) {
    if (typeof addressOrCredential === "string") {
      const obj = await this.query({
        method: "getUtxosWithUnit",
        params: {
          address: addressOrCredential,
          unit: unit
        }
      })
      //console.log(JSON.stringify(obj, null, 2))
      return obj
    } else {
      const credentialBech32NotAKey = addressOrCredential.type === "Key"
        ? C.Ed25519KeyHash.from_hex(addressOrCredential.hash).to_bech32("addr_test") :
        C.ScriptHash.from_hex(addressOrCredential.hash).to_bech32("addr_test")
      const obj = await this.query({
        method: "getUtxosWithUnit",
        params: {
          credential: credentialBech32NotAKey,
          unit: unit
        }
      })
      //console.log(JSON.stringify(obj, null, 2))
      return obj
    }
  }

  async getUtxosByOutRef(outrefs) {
    const obj = await this.query({
      method: "getUtxosByOutRef",
      params: {
        outrefs: outrefs
      }
    })
    return obj
  }

  async submitTx(tx) {
    return await this.query({
      method: "submitTx",
      params: {
        cbor: tx
      }
    })
  }

  async getSymbolicAddress(name) {
    return await this.query({
      method: "getSymbolicAddress",
      params: {
        name: name
      }
    })
  }

  async getSymbolicPrivKey(name) {
    return await this.query({
      method: "getSymbolicPrivKey",
      params: {
        name: name
      }
    })
  }

}
