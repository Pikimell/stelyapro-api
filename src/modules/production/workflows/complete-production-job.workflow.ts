import { Injectable } from '@nestjs/common';
import { ProductionJobRepository } from '../production.repository';
@Injectable()
export class CompleteProductionJobWorkflow {
  constructor(private readonly jobs: ProductionJobRepository) {}
  execute(id: string, actualAreaM2: string) {
    // Stock consumption is recorded with a separate explicit warehouse issue document.
    return this.jobs.update(
      id,
      { status: 'ready', actualAreaM2, completedAt: new Date() },
      undefined,
      { status: { $in: ['cutting', 'welding'] } },
    );
  }
}
