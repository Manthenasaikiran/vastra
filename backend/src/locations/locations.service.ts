import { BadRequestException, Injectable, ServiceUnavailableException } from '@nestjs/common';

interface PostOfficeRecord {
  Name?: string; District?: string; State?: string; Country?: string; Pincode?: string;
  DeliveryStatus?: string; BranchType?: string;
}

@Injectable()
export class LocationsService {
  private readonly cache = new Map<string, { expiresAt: number; value: any }>();

  async byPincode(pincode: string) {
    const cached = this.cache.get(pincode);
    if (cached && cached.expiresAt > Date.now()) return cached.value;
    try {
      const response = await fetch(`https://api.postalpincode.in/pincode/${encodeURIComponent(pincode)}`, { headers: { Accept: 'application/json' } });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const body: any = await response.json();
      const first = Array.isArray(body) ? body[0] : body;
      const offices: PostOfficeRecord[] = Array.isArray(first?.PostOffice) ? first.PostOffice : [];
      if (String(first?.Status || '').toLowerCase() !== 'success' || offices.length === 0) {
        throw new BadRequestException('No delivery location was found for this PIN code.');
      }
      const uniqueOffices = Array.from(new Map(offices.map((office) => [String(office.Name || '').trim(), office])).values()).filter((office) => String(office.Name || '').trim());
      const value = {
        success: true, pincode, state: String(offices[0].State || '').trim(), district: String(offices[0].District || '').trim(),
        country: String(offices[0].Country || 'India').trim(),
        postOffices: uniqueOffices.map((office) => ({ name: String(office.Name || '').trim(), district: String(office.District || '').trim(), state: String(office.State || '').trim(), pincode: String(office.Pincode || pincode).trim(), deliveryStatus: String(office.DeliveryStatus || '').trim(), branchType: String(office.BranchType || '').trim() })),
      };
      this.cache.set(pincode, { expiresAt: Date.now() + 6 * 60 * 60 * 1000, value });
      return value;
    } catch (error) {
      if (error instanceof BadRequestException) throw error;
      throw new ServiceUnavailableException('Address lookup is temporarily unavailable. You can still enter the address manually.');
    }
  }
}
