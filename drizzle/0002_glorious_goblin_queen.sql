-- Fase 3: la web deja de ser dueña de `huesped_estancia`.
-- Aplicar solo cuando E01 ya no comparta esta base (Fase 4) o después de
-- respaldar/migrar sus datos. Rollback: ver drizzle/README.md.
ALTER TABLE "envios_administracion" DROP CONSTRAINT "envios_administracion_numero_habitacion_huesped_estancia_numero_habitacion_fk";--> statement-breakpoint
ALTER TABLE "participantes" DROP CONSTRAINT "participantes_id_habitacion_huesped_estancia_numero_habitacion_fk";--> statement-breakpoint
DROP TABLE "huesped_estancia";
