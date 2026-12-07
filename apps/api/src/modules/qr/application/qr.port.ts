/** Resolves the secret token printed in a table QR code to the table id. */
export interface QrTableLookup {
  findTableId(qrToken: string): Promise<string | null>;
}
export const QR_TABLE_LOOKUP = Symbol('QrTableLookup');
