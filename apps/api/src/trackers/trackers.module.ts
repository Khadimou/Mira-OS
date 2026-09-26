import { Module } from '@nestjs/common';
import { TrackersController } from './trackers.controller';
import { VehiclePositionsController } from './vehicle-positions.controller';
import { TrackersService } from './trackers.service';

@Module({
  controllers: [TrackersController, VehiclePositionsController],
  providers: [TrackersService],
  exports: [TrackersService],
})
export class TrackersModule {}
