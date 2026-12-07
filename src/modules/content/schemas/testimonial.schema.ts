import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

@Schema({ timestamps: true, strict: 'throw', collection: 'testimonials' })
export class Testimonial {
  @Prop({ type: String, required: true })
  authorName!: string;
  @Prop({ type: Number, min: 1, max: 5, required: true })
  rating!: number;
  @Prop({ type: String, required: true })
  text!: string;
  @Prop({ type: String })
  projectDescription?: string;
  @Prop({ type: Date, required: true })
  reviewedAt!: Date;
  @Prop({ type: Boolean, default: false })
  isPublished!: boolean;
  createdAt!: Date;
  updatedAt!: Date;
}
export const TestimonialSchema = SchemaFactory.createForClass(Testimonial);
TestimonialSchema.index({ createdAt: -1, _id: -1 });
