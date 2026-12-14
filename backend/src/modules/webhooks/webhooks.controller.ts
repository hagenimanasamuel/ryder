import type { Request } from 'express';
import { Body, HeaderParam, JsonController, Post, Req } from 'routing-controllers';
import { webhooksService } from './webhooks.service.js';

interface KeyypressWebhookBody {
  type?: string;
  data?: {
    payment?: {
      id?: string;
      status?: string;
      reference?: string;
      metadata?: { bookingId?: string };
    };
  };
}

@JsonController('/webhooks')
export class WebhooksController {
  @Post('/keyypress')
  async keyypress(
    @Req() req: Request,
    @Body() body: KeyypressWebhookBody,
    @HeaderParam('x-keyypress-signature') signature?: string
  ) {
    const rawBody =
      (req as unknown as { rawBody?: string }).rawBody ?? JSON.stringify(body ?? {});
    return webhooksService.handleKeyypressDeposit({ signature, rawBody, body });
  }
}
