import { type INestApplication } from '@nestjs/common';
import { DocumentBuilder, type OpenAPIObject, SwaggerModule } from '@nestjs/swagger';
import { AUTH_COOKIES, CSRF_HEADER } from '@servo/contracts';
import { cleanupOpenApiDoc } from 'nestjs-zod';

/** Stable operation ids (`Auth_login`) → stable orval hook names (`useAuthLogin`). */
export const operationId = (controllerKey: string, methodKey: string): string =>
  `${controllerKey.replace(/Controller$/, '')}_${methodKey}`;

export function buildOpenApiDocument(app: INestApplication): OpenAPIObject {
  const config = new DocumentBuilder()
    .setTitle('Servo API')
    .setDescription(
      'Restaurant platform API. Errors are RFC 9457 Problem Details (`application/problem+json`) ' +
        `with a stable \`code\`. Browser clients authenticate with the \`${AUTH_COOKIES.access}\` cookie ` +
        `and must echo the \`${AUTH_COOKIES.csrf}\` cookie in \`${CSRF_HEADER}\` on unsafe methods; ` +
        'mobile clients use `Authorization: Bearer`.',
    )
    .setVersion('1.0.0')
    .addServer('/', 'This server')
    .addCookieAuth(AUTH_COOKIES.access, { type: 'apiKey', in: 'cookie', name: AUTH_COOKIES.access })
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, config, {
    operationIdFactory: operationId,
  });
  return cleanupOpenApiDoc(document);
}
