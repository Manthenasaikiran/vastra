import { BadRequestException, Controller, Get, Param } from '@nestjs/common';
import { LocationsService } from './locations.service';

@Controller('locations')
export class LocationsController {
  constructor(private readonly locationsService: LocationsService) {}

  @Get('pincode/:pincode')
  byPincode(@Param('pincode') pincode: string) {
    if (!/^\d{6}$/.test(pincode)) throw new BadRequestException('Enter a valid 6-digit PIN code.');
    return this.locationsService.byPincode(pincode);
  }
}
