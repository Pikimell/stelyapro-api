import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import Decimal from 'decimal.js';
import { Connection } from 'mongoose';
import { ResourceQueryDto } from '../../common/dto/pagination-query.dto';
import { objectId } from '../../common/persistence/resource.repository';
import { quantity } from '../../common/types/money.type';
import { ReferenceService } from '../../infrastructure/database/reference.service';
import { TransactionService } from '../../infrastructure/database/transaction.service';
import { RoomRepository } from '../orders/orders.repository';
import { OrderService } from '../orders/orders.service';
import { CreateRoomMeasurementDto, PointDto } from './dto/measurements.dto';
import { RoomMeasurementRepository } from './measurements.repository';

export function measurementGeometry(vertices: PointDto[], shape: string, shrinkage: string) {
  if (
    (shape === 'rectangle' && vertices.length !== 4) ||
    (shape === 'l_shape' && vertices.length !== 6)
  )
    throw new BadRequestException('Shape vertex count does not match');
  const cross = (a: PointDto, b: PointDto, c: PointDto) =>
    (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
  const intersects = (a: PointDto, b: PointDto, c: PointDto, d: PointDto) => {
    const on = (p: PointDto, q: PointDto, r: PointDto) =>
      cross(p, q, r) === 0 &&
      r.x >= Math.min(p.x, q.x) &&
      r.x <= Math.max(p.x, q.x) &&
      r.y >= Math.min(p.y, q.y) &&
      r.y <= Math.max(p.y, q.y);
    return (
      (cross(a, b, c) * cross(a, b, d) < 0 && cross(c, d, a) * cross(c, d, b) < 0) ||
      on(a, b, c) ||
      on(a, b, d) ||
      on(c, d, a) ||
      on(c, d, b)
    );
  };
  for (let i = 0; i < vertices.length; i++)
    for (let j = i + 1; j < vertices.length; j++) {
      if (j === i + 1 || (i === 0 && j === vertices.length - 1)) continue;
      if (
        intersects(
          vertices[i],
          vertices[(i + 1) % vertices.length],
          vertices[j],
          vertices[(j + 1) % vertices.length],
        )
      )
        throw new BadRequestException('Polygon must not intersect itself');
    }
  let twiceArea = new Decimal(0),
    perimeter = new Decimal(0);
  for (let i = 0; i < vertices.length; i++) {
    const a = vertices[i],
      b = vertices[(i + 1) % vertices.length],
      c = vertices[(i + 2) % vertices.length];
    const dx = new Decimal(b.x).minus(a.x),
      dy = new Decimal(b.y).minus(a.y);
    if (dx.isZero() && dy.isZero()) throw new BadRequestException('Duplicate adjacent vertices');
    if (shape !== 'polygon') {
      const dot = dx.mul(c.x - b.x).plus(dy.mul(c.y - b.y));
      if (!dot.isZero())
        throw new BadRequestException('Rectangle and L shape edges must be perpendicular');
    }
    twiceArea = twiceArea.plus(new Decimal(a.x).mul(b.y).minus(new Decimal(b.x).mul(a.y)));
    perimeter = perimeter.plus(dx.pow(2).plus(dy.pow(2)).sqrt());
  }
  const area = twiceArea.abs().div(2_000_000),
    percent = new Decimal(shrinkage);
  if (area.isZero() || percent.gte(100)) throw new BadRequestException('Invalid area or shrinkage');
  return {
    areaM2: quantity(area),
    perimeterM: quantity(perimeter.div(1000)),
    cornerCount: vertices.length,
    cuttingAreaM2: quantity(area.mul(new Decimal(1).minus(percent.div(100)).pow(2))),
  };
}
@Injectable()
export class RoomMeasurementService {
  constructor(
    readonly repository: RoomMeasurementRepository,
    private readonly rooms: RoomRepository,
    private readonly orders: OrderService,
    private readonly references: ReferenceService,
    private readonly transactions: TransactionService,
    @InjectConnection() private readonly connection: Connection,
  ) {}
  list(query: ResourceQueryDto) {
    return this.repository.list(query);
  }
  get(id: string) {
    return this.repository.get(id);
  }
  async listForRoom(roomId: string, query: ResourceQueryDto) {
    await this.rooms.get(roomId);
    return this.repository.list(query, { roomId: objectId(roomId) });
  }
  createForRoom(roomId: string, data: CreateRoomMeasurementDto) {
    const calculated = measurementGeometry(
      data.geometry.vertices,
      data.shapeType,
      data.shrinkagePercent ?? '0',
    );
    return this.transactions.run(async (session) => {
      await this.references.check(data, { measuredBy: 'Employee' }, session);
      const room = await this.rooms.get(roomId, session);
      const order = await this.orders.repository.get(room.orderId.toString(), session);
      if (['completed', 'cancelled'].includes(order.stage))
        throw new BadRequestException('Order is closed');
      // Lock the parent as well so lifecycle changes serialize with new measurements.
      await this.orders.repository.model.updateOne(
        { _id: order._id },
        { $inc: { workflowRevision: 1 } },
        { session },
      );
      const versioned = await this.connection
        .model('Room')
        .findByIdAndUpdate(roomId, { $inc: { measurementRevision: 1 } }, { new: true, session });
      return this.repository.create(
        {
          ...data,
          ...calculated,
          geometry: { vertices: data.geometry.vertices },
          roomId,
          version: versioned!.measurementRevision,
        },
        session,
      );
    });
  }
}
