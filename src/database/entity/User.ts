import { BaseEntity, Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from "typeorm";

export type UserRole = "user" | "admin";
// Separate from existing User entity; maps to table 'users'
@Entity("user")
export class User extends BaseEntity {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ type: "varchar", length: 255, unique: true })
  email: string;

  @Column({ type: "varchar", length: 255, nullable: true })
  full_name?: string;

  @Column({
    type: "enum",
    enum: ["user", "admin"],
    enumName: "enum_user_role",
    default: "user"
  })
  role: UserRole;// e.g., 'admin' | 'user'

  @Column({ type: "text" })
  password: string;
 
  @CreateDateColumn({ type: "timestamp", default: () => "CURRENT_TIMESTAMP" })
  created_at: Date;
}


