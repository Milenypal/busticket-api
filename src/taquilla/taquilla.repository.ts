import {Inject, Injectable, NotFoundException} from '@nestjs/common';
import sql from 'mssql';
import {DB} from '../infra/infra.module';
import {FilaComprobante} from '../comprobante/comprobante.factory';
import {PagoDto} from './dto/pago.dto';
import {PasajeroDto} from './dto/pasajero.dto';
import {ReservaDto} from './dto/reserva.dto';

/**
 * Repository Pattern: acceso a pasajeros, reservas, pagos y comprobantes.
 * Todas las consultas filtran por el operador (taquilla) del token validado.
 */
@Injectable()
export class TaquillaRepository {
  constructor(@Inject(DB) private db: sql.ConnectionPool) {}
  private req(op: string) { return this.db.request().input('Operador', sql.VarChar(100), op); }
  private uno<T>(rows: T[]): T { if (!rows.length) throw new NotFoundException('Registro inexistente.'); return rows[0]; }

  async crearPasajero(op: string, d: PasajeroDto) {
    const r = await this.req(op).input('doc', sql.VarChar(16), d.documento).input('nombre', sql.NVarChar(100), d.nombre.trim())
      .query(`INSERT dbo.Pasajero(Operador,Documento,Nombre) OUTPUT inserted.PasajeroID,inserted.Documento,inserted.Nombre
              VALUES (@Operador,@doc,@nombre)`);
    return r.recordset[0];
  }
  async editarPasajero(op: string, id: number, d: PasajeroDto) {
    const r = await this.req(op).input('id', sql.Int, id).input('doc', sql.VarChar(16), d.documento)
      .input('nombre', sql.NVarChar(100), d.nombre.trim()).query(`UPDATE dbo.Pasajero SET Nombre=@nombre,Documento=@doc
      OUTPUT inserted.PasajeroID,inserted.Documento,inserted.Nombre WHERE PasajeroID=@id AND Operador=@Operador`);
    return this.uno(r.recordset);
  }
  async listarPasajeros(op: string) {
    return (await this.req(op).query('SELECT PasajeroID,Documento,Nombre FROM dbo.Pasajero WHERE Operador=@Operador ORDER BY PasajeroID')).recordset;
  }
  /** Invoca el procedimiento almacenado dbo.sp_RegistrarReserva (repositorio busticket-db). */
  async reservar(op: string, d: ReservaDto) {
    const r = await this.req(op).input('Solicitud', sql.UniqueIdentifier, d.solicitud).input('PasajeroID', sql.Int, d.pasajeroId)
      .input('ViajeID', sql.Int, d.viajeId).input('AsientoID', sql.Int, d.asientoId).execute('dbo.sp_RegistrarReserva');
    return r.recordset[0];
  }
  async reserva(op: string, id: number) {
    const r = await this.req(op).input('id', sql.Int, id).query(`SELECT ReservaID,ViajeID,AsientoID,PasajeroID,Precio,Estado,CreadaUTC
        FROM dbo.Reserva WHERE Operador=@Operador AND ReservaID=@id`);
    return this.uno(r.recordset);
  }
  async cancelar(op: string, id: number) {
    const r = await this.req(op).input('id', sql.Int, id).query(`
        UPDATE dbo.Reserva SET Estado='CANCELADA' OUTPUT inserted.ReservaID,inserted.Estado
        WHERE ReservaID=@id AND Operador=@Operador AND Estado IN ('RESERVADA','CANCELADA');
        IF @@ROWCOUNT=0 BEGIN
          IF EXISTS(SELECT 1 FROM dbo.Reserva WHERE ReservaID=@id AND Operador=@Operador)
            THROW 51009,'Una venta confirmada no se puede cancelar.',1;
          THROW 51004,'Reserva inexistente.',1;
        END`);
    return r.recordset[0];
  }
  async pagar(op: string, id: number, d: PagoDto) {
    return (await this.req(op).input('ReservaID', sql.Int, id).input('Metodo', sql.VarChar(16), d.metodo)
      .execute('dbo.sp_RegistrarPago')).recordset[0];
  }
  async filaComprobante(op: string, id: number): Promise<FilaComprobante> {
    const r = await this.req(op).input('id', sql.Int, id).query(`
      SELECT c.Numero,p.Monto,p.Metodo,p.FechaUTC,r.ReservaID,a.Numero AS Asiento,
             v.SalidaUTC,t.Origen,t.Destino,s.Nombre AS Pasajero
      FROM dbo.Reserva r JOIN dbo.Pago p ON r.ReservaID=p.ReservaID
      JOIN dbo.Comprobante c ON c.PagoID=p.PagoID JOIN dbo.Viaje v ON v.ViajeID=r.ViajeID
      JOIN dbo.Ruta t ON t.RutaID=v.RutaID JOIN dbo.Pasajero s ON s.PasajeroID=r.PasajeroID
      JOIN dbo.Asiento a ON a.AsientoID=r.AsientoID WHERE r.Operador=@Operador AND r.ReservaID=@id`);
    return this.uno(r.recordset as FilaComprobante[]);
  }
}
