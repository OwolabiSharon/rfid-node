import { MigrationInterface, QueryRunner } from "typeorm";

export class initial1762400019545 implements MigrationInterface {
    name = 'initial1762400019545'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TYPE "public"."enum_user_role" AS ENUM('user', 'admin')`);
        await queryRunner.query(`CREATE TABLE "user" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "email" character varying(255) NOT NULL, "full_name" character varying(255), "role" "public"."enum_user_role" NOT NULL DEFAULT 'user', "password_hash" text NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_e12875dfb3b1d92d7d7c5377e22" UNIQUE ("email"), CONSTRAINT "PK_cace4a159ff9f2512dd42373760" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "items" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "rfid_uid" character varying(255) NOT NULL, "name" character varying(255) NOT NULL, "category" character varying(255), "quantity" integer NOT NULL DEFAULT '0', "location" character varying(255), "threshold" integer NOT NULL DEFAULT '10', "status" character varying(50) NOT NULL DEFAULT 'ok', "created_by" uuid, "created_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_b20092c41e51a59264677035929" UNIQUE ("rfid_uid"), CONSTRAINT "PK_ba5885359424c15ca6b9e79bcf6" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "rfid_scans" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "item_id" uuid NOT NULL, "action" character varying(50) NOT NULL, "quantity_change" integer NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_1583a5327eb4a4f17a8f4238f7d" PRIMARY KEY ("id"))`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE "rfid_scans"`);
        await queryRunner.query(`DROP TABLE "items"`);
        await queryRunner.query(`DROP TABLE "user"`);
        await queryRunner.query(`DROP TYPE "public"."enum_user_role"`);
    }

}
