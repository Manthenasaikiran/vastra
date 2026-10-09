import { BadGatewayException, Injectable, ServiceUnavailableException } from '@nestjs/common';

export type VisionMode = 'VISUAL_SEARCH' | 'TRY_ON';

@Injectable()
export class VisionService {
  private readonly providerUrl = process.env.VASTRA_VISION_PROVIDER_URL?.replace(/\/$/, '');
  private readonly providerKey = process.env.VASTRA_VISION_PROVIDER_KEY;

  isConfigured() { return Boolean(this.providerUrl && this.providerKey); }

  async run(mode: VisionMode, image: Express.Multer.File, context: Record<string, unknown> = {}) {
    if (!this.isConfigured()) {
      throw new ServiceUnavailableException(
        'Vastra Vision is not configured. Set VASTRA_VISION_PROVIDER_URL and VASTRA_VISION_PROVIDER_KEY on the backend.',
      );
    }

    const payload = {
      mode,
      image: {
        mimeType: image.mimetype,
        base64: image.buffer.toString('base64'),
      },
      context,
    };

    try {
      const response = await fetch(`${this.providerUrl}/v1/vastra/vision`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.providerKey}`,
        },
        body: JSON.stringify(payload),
      });
      const data = (await response.json().catch(() => ({}))) as { message?: string };
      if (!response.ok) throw new Error(data?.message || `Vision provider returned ${response.status}`);
      return data;
    } catch (error: any) {
      throw new BadGatewayException(`Vastra Vision provider failed: ${error?.message || 'unknown error'}`);
    }
  }
}
