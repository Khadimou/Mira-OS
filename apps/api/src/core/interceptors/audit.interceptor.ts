import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable, tap } from 'rxjs';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class AuditInterceptor implements NestInterceptor {
  constructor(private readonly prisma: PrismaService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest();
    const method = request.method as string;

    if (!['POST', 'PATCH', 'PUT', 'DELETE'].includes(method) || request.path?.includes('/auth/login')) {
      return next.handle();
    }

    const user = request.user;
    const entityType = this.entityFromPath(request.path ?? request.url ?? 'unknown');

    return next.handle().pipe(
      tap(async (result: any) => {
        await this.prisma.auditLog
          .create({
            data: {
              userId: user?.sub ?? user?.id,
              action: method,
              entityType,
              entityId: result?.id ?? request.params?.id ?? 'unknown',
              after: this.safeJson(result),
              metadata: {
                path: request.path ?? request.url,
                params: request.params,
              },
            },
          })
          .catch(() => undefined);
      }),
    );
  }

  private entityFromPath(path: string): string {
    const clean = path.replace(/^\/api\/v1\//, '').replace(/^\//, '');
    return clean.split('/')[0] || 'unknown';
  }

  private safeJson(value: unknown) {
    try {
      return JSON.parse(JSON.stringify(value));
    } catch {
      return undefined;
    }
  }
}
