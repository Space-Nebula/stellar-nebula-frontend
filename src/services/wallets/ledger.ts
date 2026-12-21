import type TransportWebUSB from '@ledgerhq/hw-transport-webusb'
import type Str from '@ledgerhq/hw-app-str'
import { Buffer } from 'buffer'
import type { PublicKey, StellarNetwork, XDR } from '@/types'

const LEDGER_STELLAR_PATH = "44'/148'/0'"

/** Stellar app v3 is the oldest release this integration supports. */
const MIN_SUPPORTED_STELLAR_APP_MAJOR = 3

let activeTransport: TransportWebUSB | null = null

function mapLedgerError(error: unknown, fallback: string): Error {
  const message = error instanceof Error ? error.message : String(error)
  const lowerMessage = message.toLowerCase()

  if (lowerMessage.includes('disconnected') || lowerMessage.includes('device was disconnected')) {
    return new Error('Ledger device disconnected. Reconnect your Ledger and try again.')
  }

  if (lowerMessage.includes('denied') || lowerMessage.includes('reject')) {
    return new Error('Ledger request was rejected on the device.')
  }

  if (lowerMessage.includes('no device selected') || lowerMessage.includes('not found')) {
    return new Error('No Ledger device selected. Connect and unlock your Ledger, then try again.')
  }

  if (
    lowerMessage.includes('app version') ||
    lowerMessage.includes('cla not supported') ||
    lowerMessage.includes('ins not supported') ||
    lowerMessage.includes('0x6e00')
  ) {
    return new Error(
      'Ledger Stellar app version is not supported. Open Ledger Live, update the Stellar app to v3 or later (v4+ recommended), then reconnect the device.'
    )
  }

  if (lowerMessage.includes('unsupported') || lowerMessage.includes('webusb')) {
    return new Error('Ledger WebUSB is not supported in this browser.')
  }

  return new Error(message || fallback)
}

function assertSupportedAppVersion(version: string | null): void {
  if (!version) return
  const major = Number.parseInt(version.split('.')[0] ?? '', 10)
  if (Number.isFinite(major) && major < MIN_SUPPORTED_STELLAR_APP_MAJOR) {
    throw new Error(
      `Ledger Stellar app v${version} is not supported. Update the Stellar app to v3 or later (v4+ recommended) via Ledger Live, then reconnect.`
    )
  }
}

async function createLedgerApp(): Promise<Str> {
  try {
    const [{ default: WebUSB }, { default: StellarApp }] = await Promise.all([
      import('@ledgerhq/hw-transport-webusb'),
      import('@ledgerhq/hw-app-str'),
    ])
    activeTransport = activeTransport ?? (await WebUSB.request())
    return new StellarApp(activeTransport)
  } catch (error) {
    throw mapLedgerError(error, 'Failed to connect Ledger device.')
  }
}

/**
 * Detect the running Stellar app version so v3 and v4+ devices both work.
 * Older `@ledgerhq/hw-app-str` builds may not expose `getAppInfo`; treat that
 * as "unknown" and let the signing call surface any version error instead.
 */
export async function getLedgerAppVersion(app: Str): Promise<string | null> {
  try {
    const info = await (
      app as Str & { getAppInfo?: () => Promise<{ version?: string }> }
    ).getAppInfo?.()
    return typeof info?.version === 'string' ? info.version : null
  } catch {
    return null
  }
}

async function assertLedgerAppSupported(app: Str): Promise<string | null> {
  const version = await getLedgerAppVersion(app)
  assertSupportedAppVersion(version)
  return version
}

export async function isLedgerAvailable(): Promise<boolean> {
  try {
    const { default: WebUSB } = await import('@ledgerhq/hw-transport-webusb')
    return await WebUSB.isSupported()
  } catch {
    return false
  }
}

export async function connectLedger(): Promise<PublicKey> {
  const app = await createLedgerApp()

  try {
    await assertLedgerAppSupported(app)
    const { rawPublicKey } = await app.getPublicKey(LEDGER_STELLAR_PATH, true)
    const { StrKey } = await import('@stellar/stellar-sdk')
    return StrKey.encodeEd25519PublicKey(rawPublicKey)
  } catch (error) {
    throw mapLedgerError(error, 'Failed to retrieve the Ledger public key.')
  }
}

export async function signTransactionWithLedger(
  xdr: XDR,
  networkPassphrase: string,
  publicKey: PublicKey
): Promise<XDR> {
  const app = await createLedgerApp()

  try {
    await assertLedgerAppSupported(app)
    const { Keypair, TransactionBuilder } = await import('@stellar/stellar-sdk')
    const transaction = TransactionBuilder.fromXDR(xdr, networkPassphrase)
    // stellar-sdk 17 returns a plain Uint8Array; the Ledger app API takes a Buffer.
    const { signature } = await app.signTransaction(
      LEDGER_STELLAR_PATH,
      Buffer.from(transaction.signatureBase())
    )

    transaction.addSignature(
      Keypair.fromPublicKey(publicKey).publicKey(),
      signature.toString('base64')
    )

    return transaction.toXDR()
  } catch (error) {
    throw mapLedgerError(error, 'Failed to sign transaction with Ledger.')
  }
}

export async function disconnectLedger(): Promise<void> {
  if (!activeTransport) return

  try {
    await activeTransport.close()
  } finally {
    activeTransport = null
  }
}

export function getLedgerNetwork(network: StellarNetwork): StellarNetwork {
  return network
}
