import { BadRequestException, Injectable } from '@nestjs/common';
import { WorkShiftRepository } from '../workforce.repository';
@Injectable()
export class CloseWorkShiftWorkflow {
  constructor(private readonly shifts: WorkShiftRepository) {}
  async execute(id: string, endedAt: string) {
    const shift = await this.shifts.get(id);
    if (new Date(endedAt) < shift.startedAt)
      throw new BadRequestException('endedAt must be on or after startedAt');
    return this.shifts.update(id, { endedAt: new Date(endedAt) }, undefined, { endedAt: null });
  }
}
