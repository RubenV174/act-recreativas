CREATE SEQUENCE "public"."actividades_numero_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1;--> statement-breakpoint
CREATE TABLE "actividades" (
	"id" varchar(10) PRIMARY KEY DEFAULT 'ACT-' || lpad(nextval('actividades_numero_seq')::text, 3, '0') NOT NULL,
	"nombre" varchar(100) NOT NULL,
	"fecha_actividad" date NOT NULL,
	"hora_inicio" time NOT NULL,
	"hora_fin" time NOT NULL,
	"lugar" varchar(80) NOT NULL,
	"tipo" varchar(10) NOT NULL,
	"cupo_maximo" integer NOT NULL,
	"estado" varchar(12) DEFAULT 'Programada' NOT NULL,
	"fecha_creacion" date DEFAULT current_date NOT NULL,
	"id_monitor" integer NOT NULL,
	"id_coordinador" integer NOT NULL,
	CONSTRAINT "actividades_tipo_check" CHECK ("actividades"."tipo" in ('Torneo', 'Recreativa')),
	CONSTRAINT "actividades_estado_check" CHECK ("actividades"."estado" in ('Programada', 'Finalizada')),
	CONSTRAINT "actividades_cupo_check" CHECK ("actividades"."cupo_maximo" > 0),
	CONSTRAINT "actividades_horario_check" CHECK ("actividades"."hora_fin" > "actividades"."hora_inicio")
);
--> statement-breakpoint
CREATE TABLE "envios_administracion" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "envios_administracion_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"id_actividad" varchar(10) NOT NULL,
	"folio_origen" varchar(20) NOT NULL,
	"numero_habitacion" varchar(10) NOT NULL,
	"nombre_participante" varchar(150) NOT NULL,
	"tipo_concurso" varchar(10) NOT NULL,
	"posicion" integer NOT NULL,
	"importe" numeric(10, 2) NOT NULL,
	"fecha_hora" varchar(25) NOT NULL,
	"payload" jsonb NOT NULL,
	"estado" varchar(12) DEFAULT 'pendiente' NOT NULL,
	"id_movimiento" integer,
	"id_cuenta" integer,
	"acuse" jsonb,
	"error" varchar(1000),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "envios_administracion_folio_origen_unique" UNIQUE("folio_origen"),
	CONSTRAINT "envios_administracion_estado_check" CHECK ("envios_administracion"."estado" in ('pendiente', 'enviado', 'error'))
);
--> statement-breakpoint
CREATE TABLE "huesped_estancia" (
	"numero_habitacion" varchar(10) PRIMARY KEY NOT NULL,
	"nombre_huesped" varchar(150) NOT NULL,
	"fecha_entrada" date NOT NULL,
	"fecha_salida" date NOT NULL,
	CONSTRAINT "huesped_estancia_fechas_check" CHECK ("huesped_estancia"."fecha_salida" >= "huesped_estancia"."fecha_entrada")
);
--> statement-breakpoint
CREATE TABLE "listas_asistencia" (
	"folio" varchar(20) PRIMARY KEY NOT NULL,
	"id_actividad" varchar(10) NOT NULL,
	"fecha_generacion" date DEFAULT current_date NOT NULL,
	"hora_generacion" time DEFAULT current_time NOT NULL,
	"id_responsable" integer NOT NULL,
	"observaciones" varchar(500),
	"firma_coordinador" boolean DEFAULT false NOT NULL,
	CONSTRAINT "listas_asistencia_id_actividad_unique" UNIQUE("id_actividad")
);
--> statement-breakpoint
CREATE TABLE "participantes" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "participantes_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"id_actividad" varchar(10) NOT NULL,
	"id_habitacion" varchar(10) NOT NULL,
	"nombre" varchar(150) NOT NULL,
	"asistencia" varchar(12) DEFAULT 'Pendiente' NOT NULL,
	"num_equipo" integer,
	CONSTRAINT "participantes_actividad_habitacion_unique" UNIQUE("id_actividad","id_habitacion"),
	CONSTRAINT "participantes_asistencia_check" CHECK ("participantes"."asistencia" in ('Pendiente', 'Asistió', 'No asistió')),
	CONSTRAINT "participantes_equipo_check" CHECK ("participantes"."num_equipo" is null or "participantes"."num_equipo" between 1 and 4)
);
--> statement-breakpoint
CREATE TABLE "resultados" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "resultados_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"id_actividad" varchar(10) NOT NULL,
	"id_habitacion" varchar(10) NOT NULL,
	"posicion" integer NOT NULL,
	"importe" numeric(10, 2) NOT NULL,
	CONSTRAINT "resultados_actividad_posicion_unique" UNIQUE("id_actividad","posicion"),
	CONSTRAINT "resultados_actividad_habitacion_unique" UNIQUE("id_actividad","id_habitacion"),
	CONSTRAINT "resultados_posicion_check" CHECK ("resultados"."posicion" >= 1),
	CONSTRAINT "resultados_importe_check" CHECK ("resultados"."importe" >= 0)
);
--> statement-breakpoint
CREATE TABLE "usuarios" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "usuarios_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"nombre" varchar(100) NOT NULL,
	"rol" varchar(30) NOT NULL,
	CONSTRAINT "usuarios_rol_check" CHECK ("usuarios"."rol" in ('Coordinador', 'Monitor', 'Apoyo'))
);
--> statement-breakpoint
ALTER TABLE "actividades" ADD CONSTRAINT "actividades_id_monitor_usuarios_id_fk" FOREIGN KEY ("id_monitor") REFERENCES "public"."usuarios"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "actividades" ADD CONSTRAINT "actividades_id_coordinador_usuarios_id_fk" FOREIGN KEY ("id_coordinador") REFERENCES "public"."usuarios"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "envios_administracion" ADD CONSTRAINT "envios_administracion_id_actividad_actividades_id_fk" FOREIGN KEY ("id_actividad") REFERENCES "public"."actividades"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "envios_administracion" ADD CONSTRAINT "envios_administracion_numero_habitacion_huesped_estancia_numero_habitacion_fk" FOREIGN KEY ("numero_habitacion") REFERENCES "public"."huesped_estancia"("numero_habitacion") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "listas_asistencia" ADD CONSTRAINT "listas_asistencia_id_actividad_actividades_id_fk" FOREIGN KEY ("id_actividad") REFERENCES "public"."actividades"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "listas_asistencia" ADD CONSTRAINT "listas_asistencia_id_responsable_usuarios_id_fk" FOREIGN KEY ("id_responsable") REFERENCES "public"."usuarios"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "participantes" ADD CONSTRAINT "participantes_id_actividad_actividades_id_fk" FOREIGN KEY ("id_actividad") REFERENCES "public"."actividades"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "participantes" ADD CONSTRAINT "participantes_id_habitacion_huesped_estancia_numero_habitacion_fk" FOREIGN KEY ("id_habitacion") REFERENCES "public"."huesped_estancia"("numero_habitacion") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "resultados" ADD CONSTRAINT "resultados_participante_fk" FOREIGN KEY ("id_actividad","id_habitacion") REFERENCES "public"."participantes"("id_actividad","id_habitacion") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "actividades_fecha_idx" ON "actividades" USING btree ("fecha_actividad");--> statement-breakpoint
CREATE INDEX "actividades_estado_idx" ON "actividades" USING btree ("estado");--> statement-breakpoint
CREATE INDEX "actividades_tipo_idx" ON "actividades" USING btree ("tipo");--> statement-breakpoint
CREATE INDEX "envios_administracion_actividad_idx" ON "envios_administracion" USING btree ("id_actividad");--> statement-breakpoint
CREATE INDEX "listas_asistencia_actividad_idx" ON "listas_asistencia" USING btree ("id_actividad");--> statement-breakpoint
CREATE INDEX "participantes_actividad_idx" ON "participantes" USING btree ("id_actividad");