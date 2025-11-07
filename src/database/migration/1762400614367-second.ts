import { MigrationInterface, QueryRunner } from "typeorm";

export class second1762400614367 implements MigrationInterface {
    name = 'second1762400614367'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "user" RENAME COLUMN "password_hash" TO "password"`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "user" RENAME COLUMN "password" TO "password_hash"`);
    }

}
