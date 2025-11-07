import { BaseEntity, Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from "typeorm";

@Entity("rfid_scans")
export class RfidScan extends BaseEntity {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ type: "uuid" })
  item_id: string; // references items.id (no FK required)

  @Column({ type: "varchar", length: 50 })
  action: string; // 'check_in' | 'check_out' | 'adjust'

  @Column({ type: "integer" })
  quantity_change: number;

  @CreateDateColumn({ type: "timestamp", default: () => "CURRENT_TIMESTAMP" })
  created_at: Date;
}


