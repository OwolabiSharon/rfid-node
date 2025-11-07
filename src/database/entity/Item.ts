import { BaseEntity, Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from "typeorm";

@Entity("items")
export class Item extends BaseEntity {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ type: "varchar", length: 255, unique: true })
  rfid_uid: string;

  @Column({ type: "varchar", length: 255 })
  name: string;

  // Category stored as plain string (no separate categories table)
  @Column({ type: "varchar", length: 255, nullable: true })
  category?: string;

  @Column({ type: "integer", default: 0 })
  quantity: number;

  @Column({ type: "varchar", length: 255, nullable: true })
  location?: string;

  @Column({ type: "integer", default: 10 })
  threshold: number;

  @Column({ type: "varchar", length: 50, default: "ok" })
  status: string; // 'ok' | 'low_stock' | 'out_of_stock' | 'checked_out'

  // Store creator as UUID string; no FK/relationship required
  @Column({ type: "uuid", nullable: true })
  created_by?: string;

  @CreateDateColumn({ type: "timestamp", default: () => "CURRENT_TIMESTAMP" })
  created_at: Date;
}


