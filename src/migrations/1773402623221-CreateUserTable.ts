import { MigrationInterface, QueryRunner } from 'typeorm'

export class CreateUserTable1773402623221 implements MigrationInterface {
  name = 'CreateUserTable1773402623221'

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "user" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(), 
        "name" character varying(255) NOT NULL, 
        "email" character varying(255) NOT NULL, 
        "firebase_id" character varying(255) NOT NULL, 
        "created_at" TIMESTAMP NOT NULL DEFAULT now(), 
        "updated_at" TIMESTAMP NOT NULL DEFAULT now(), 
        CONSTRAINT "uq_user_firebase_id" UNIQUE ("firebase_id"), 
        CONSTRAINT "uq_user_email" UNIQUE ("email"), 
        CONSTRAINT "PK_cace4a159ff9f2512dd42373760" PRIMARY KEY ("id"))`,
    )
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "user"`)
  }
}
