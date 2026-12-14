# Migraciones Drizzle de la web

La base de la web es propiedad de este repo. `huesped_estancia` es propiedad de
E01 y, desde la Fase 3, ya no forma parte del esquema de la web.

## Comandos

```bash
pnpm db:generate   # genera una migración a partir de lib/db/schema.ts
pnpm db:migrate    # aplica las migraciones pendientes
pnpm db:seed       # datos de demo (sin estancias; esas viven en E01)
```

## Migración 0002: quitar `huesped_estancia`

`0002_glorious_goblin_queen.sql` elimina la tabla y las dos FKs:

- `participantes.id_habitacion`
- `envios_administracion.numero_habitacion`

**No la apliques contra una base compartida con E01.** Mientras E01 siga
leyendo `huesped_estancia` en la misma base (antes de la Fase 4), la web puede
desplegarse sin aplicarla: el código ya no consulta la tabla. Aplícala cuando la
base sea exclusiva de la web o después de migrar los datos a la base de E01.

## Rollback

La migración es destructiva: al eliminar la tabla se pierden las estancias de
esa base. Para revertir hay que recrear la tabla y las FKs, y restaurar los
datos desde E01 o desde un respaldo:

```sql
CREATE TABLE "huesped_estancia" (
  "numero_habitacion" varchar(10) PRIMARY KEY NOT NULL,
  "nombre_huesped" varchar(150) NOT NULL,
  "fecha_entrada" date NOT NULL,
  "fecha_salida" date NOT NULL,
  CONSTRAINT "huesped_estancia_fechas_check"
    CHECK ("fecha_salida" >= "fecha_entrada")
);

ALTER TABLE "participantes"
  ADD CONSTRAINT "participantes_id_habitacion_huesped_estancia_numero_habitacion_fk"
  FOREIGN KEY ("id_habitacion") REFERENCES "huesped_estancia"("numero_habitacion");

ALTER TABLE "envios_administracion"
  ADD CONSTRAINT "envios_administracion_numero_habitacion_huesped_estancia_numero_habitacion_fk"
  FOREIGN KEY ("numero_habitacion") REFERENCES "huesped_estancia"("numero_habitacion");
```

No hay un `down.sql` automático: Drizzle no lo ejecuta y el rollback requiere
restaurar datos, no solo recrear el esquema.
