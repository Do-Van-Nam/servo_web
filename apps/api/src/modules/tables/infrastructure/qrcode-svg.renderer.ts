import { Injectable } from '@nestjs/common';
import { toString } from 'qrcode';
import { type QrRenderer } from '../application/tables.port';

@Injectable()
export class QrcodeSvgRenderer implements QrRenderer {
  svg(content: string): Promise<string> {
    return toString(content, { type: 'svg', errorCorrectionLevel: 'M', margin: 2, width: 512 });
  }
}
