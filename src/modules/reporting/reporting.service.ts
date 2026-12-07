import { Injectable } from '@nestjs/common';
import { PipelineStage } from 'mongoose';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { ReportingRepository } from './reporting.repository';
@Injectable()
export class ReportingService {
  constructor(private readonly repository: ReportingRepository) {}
  private financialPipeline(search?: string): PipelineStage[] {
    const db = this.repository.connection;
    const pipeline: PipelineStage[] = [];
    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      pipeline.push({
        $match: {
          $or: [
            { number: { $regex: escaped, $options: 'i' } },
            { city: { $regex: escaped, $options: 'i' } },
          ],
        },
      });
    }
    pipeline.push(
      {
        $lookup: {
          from: db.model('Estimate').collection.name,
          let: { order: '$_id' },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [{ $eq: ['$orderId', '$$order'] }, { $eq: ['$status', 'accepted'] }],
                },
              },
            },
          ],
          as: 'estimate',
        },
      },
      {
        $lookup: {
          from: db.model('Payment').collection.name,
          let: { order: '$_id' },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [{ $eq: ['$orderId', '$$order'] }, { $eq: ['$status', 'completed'] }],
                },
              },
            },
            {
              $group: {
                _id: null,
                amount: {
                  $sum: {
                    $cond: [
                      { $eq: ['$type', 'refund'] },
                      { $multiply: ['$amount', -1] },
                      '$amount',
                    ],
                  },
                },
              },
            },
          ],
          as: 'payments',
        },
      },
      {
        $set: {
          acceptedTotal: {
            $ifNull: [{ $arrayElemAt: ['$estimate.totalAmount', 0] }, { $toDecimal: '0' }],
          },
          estimatedCost: {
            $ifNull: [{ $arrayElemAt: ['$estimate.estimatedCost', 0] }, { $toDecimal: '0' }],
          },
          paidAmount: { $ifNull: [{ $arrayElemAt: ['$payments.amount', 0] }, { $toDecimal: '0' }] },
        },
      },
      {
        $set: {
          debtAmount: {
            $max: [{ $toDecimal: '0' }, { $subtract: ['$acceptedTotal', '$paidAmount'] }],
          },
          plannedMarginAmount: { $subtract: ['$acceptedTotal', '$estimatedCost'] },
        },
      },
      { $project: { estimate: 0, payments: 0, estimateRevision: 0, financialRevision: 0 } },
    );
    return pipeline;
  }
  financials(query: PaginationQueryDto, debtsOnly = false) {
    const pipeline = this.financialPipeline(query.search);
    if (debtsOnly) pipeline.push({ $match: { debtAmount: { $gt: 0 } } });
    return this.repository.paginate('Order', pipeline, query, [
      'createdAt',
      'updatedAt',
      'number',
      'acceptedTotal',
      'paidAmount',
      'debtAmount',
      'plannedMarginAmount',
    ]);
  }
  lowStock(query: PaginationQueryDto) {
    const db = this.repository.connection;
    const pipeline: PipelineStage[] = [
      {
        $lookup: {
          from: db.model('StockBalance').collection.name,
          let: { warehouse: '$warehouseId', material: '$materialId' },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ['$warehouseId', '$$warehouse'] },
                    { $eq: ['$materialId', '$$material'] },
                  ],
                },
              },
            },
          ],
          as: 'balance',
        },
      },
      {
        $set: {
          quantity: { $ifNull: [{ $arrayElemAt: ['$balance.quantity', 0] }, { $toDecimal: '0' }] },
        },
      },
      { $match: { $expr: { $lt: ['$quantity', '$minimumQuantity'] } } },
      {
        $lookup: {
          from: db.model('Material').collection.name,
          localField: 'materialId',
          foreignField: '_id',
          as: 'material',
        },
      },
      { $set: { materialName: { $arrayElemAt: ['$material.name', 0] } } },
      { $project: { material: 0, balance: 0 } },
    ];
    if (query.search)
      pipeline.push({
        $match: {
          materialName: {
            $regex: query.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
            $options: 'i',
          },
        },
      });
    return this.repository.paginate('WarehouseMaterialSetting', pipeline, query, [
      'createdAt',
      'updatedAt',
      'quantity',
      'minimumQuantity',
      'materialName',
    ]);
  }
  async dashboard() {
    const db = this.repository.connection;
    const [stages, newLeads, upcomingAppointments, financials] = await Promise.all([
      db.model('Order').aggregate([{ $group: { _id: '$stage', count: { $sum: 1 } } }]),
      db.model('Lead').countDocuments({ status: 'new' }),
      db.model('Appointment').countDocuments({
        startsAt: { $gte: new Date() },
        status: { $in: ['planned', 'en_route'] },
      }),
      db.model('Order').aggregate([
        ...this.financialPipeline(),
        {
          $group: {
            _id: null,
            acceptedTotal: { $sum: '$acceptedTotal' },
            paidAmount: { $sum: '$paidAmount' },
            debtAmount: { $sum: '$debtAmount' },
            plannedMarginAmount: { $sum: '$plannedMarginAmount' },
          },
        },
      ]),
    ]);
    const { _id: ignored, ...totals } = financials[0] ?? {
      acceptedTotal: '0.00',
      paidAmount: '0.00',
      debtAmount: '0.00',
      plannedMarginAmount: '0.00',
    };
    return {
      currency: 'UAH',
      stages: stages.map((row) => ({ stage: row._id, count: row.count })),
      newLeads,
      upcomingAppointments,
      totals,
    };
  }
}
