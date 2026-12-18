import { HttpErrorResponse } from '@angular/common/http';
import { Component, EventEmitter, Output, ViewChild } from '@angular/core';
import { FormControl, Validators } from '@angular/forms';
import { MatPaginator } from '@angular/material/paginator';
import { MatTableDataSource } from '@angular/material/table';
import { TranslateService } from '@ngx-translate/core';
import { PopUpManager } from '../../../managers/popUpManager';
import { Concepto } from '../../../models/derechos_pecuniarios/concepto';
import { EvaluacionInscripcionService } from '../../../services/evaluacion_inscripcion.service';
import { InscripcionService } from '../../../services/inscripcion.service';
import { ParametrosService } from '../../../services/parametros.service';
import { ProyectoAcademicoService } from '../../../services/proyecto_academico.service';
import { SgaCalendarioMidServiceService } from '../../../services/sga-calendario-mid.service.service';
import { SgaDerechoPecuniarioMidService } from '../../../services/sga-derecho-pecuniario-mid.service';
import { SgaAdmisionesMid } from '../../../services/sga_admisiones_mid.service';
import { TAGS_INSCRIPCION_PROGRAMA } from './def_tags_por_programa';

@Component({
    selector: 'app-resumen-configuracion',
    templateUrl: './resumen-configuracion.component.html',
    styleUrls: ['./resumen-configuracion.component.scss'],
    standalone: false
})
export class ResumenConfiguracionComponent {
  @Output() soportehijo= new EventEmitter<boolean>();
  procesos!: any
  variables: boolean = true
  resumen: boolean = false
  periodo!: any
  nivel!: number
  proyectos: any;
  criterios: any[] = [];
  fecha!: string;
  nivel_load: any;
  tiposInscrip!: any
  loading!: boolean;
  subCriterios!: any;
  periodos: any = [];
  selectednivel: any;
  FechaGlobal!: number;
  nombrePeriodo!: string;
  nombreP!: string
  criterio_selected!: any;
  proyectos_selected!: any;
  tagsObject: any = undefined;
  seccionesSuite = [
    { clave: 'info_persona', etiqueta: 'inscripcion.info_basica', icono: 'account_circle' },
    { clave: 'formacion_academica', etiqueta: 'inscripcion.formacion_academica', icono: 'school' },
    { clave: 'idiomas', etiqueta: 'inscripcion.idiomas', icono: 'public' },
    { clave: 'experiencia_laboral', etiqueta: 'inscripcion.experiencia_laboral', icono: 'work' },
    { clave: 'produccion_academica', etiqueta: 'inscripcion.produccion_academica', icono: 'book' },
    { clave: 'documento_programa', etiqueta: 'inscripcion.documento_programa', icono: 'description' },
    { clave: 'descuento_matricula', etiqueta: 'inscripcion.descuento_matricula', icono: 'attach_money' },
    { clave: 'propuesta_grado', etiqueta: 'inscripcion.propuesta_grado', icono: 'insert_drive_file' },
    { clave: 'perfil', etiqueta: 'inscripcion.perfil', icono: 'person' },
  ];
  proyectosId: any[] = []
  semanasCalendario!: number
  Calendario_academico: string = "";
  criteriosTable!: any
  SubCriterio!: MatTableDataSource<any>
  proyectoCurricular!: MatTableDataSource<any>
  derechosPecuniarios!: MatTableDataSource<any>
  cuentaDerechosPecuniarios!: MatTableDataSource<any>
  CampoControl = new FormControl('', [Validators.required]);
  Campo1Control = new FormControl('', [Validators.required]);
  Campo2Control = new FormControl('', [Validators.required]);
  displayedColumnsSubCriterios = ["nombre", "descripcion", "activo"]
  displayedColumnsDerechosPecuniarios = ["codigo", "nombre", "factor", "costo"]
  displayedColumnsProyectoCurricular = ["calendario", "facultad", "nombre", "nivel", "modalidad",]
  displayedColumnsDerechosPecuniariosCuentas = ["tipoCuneta", "descripcion"]
  @ViewChild(MatPaginator) paginator!: MatPaginator;


  constructor(
    private readonly popUpManager: PopUpManager,
    private readonly translate: TranslateService,
    private readonly sgaMidAdmisiones: SgaAdmisionesMid,
    private readonly parametrosService: ParametrosService,
    private readonly inscripcionService: InscripcionService,
    private readonly projectService: ProyectoAcademicoService,
    private readonly evaluacionService: EvaluacionInscripcionService,
    private readonly sgaCalendarioMidService: SgaCalendarioMidServiceService,
    private readonly sgaDerechoPecunarioMidService: SgaDerechoPecuniarioMidService
  ) { }

  async ngOnInit() {
    this.tagsObject = structuredClone(TAGS_INSCRIPCION_PROGRAMA);
    await this.cargarPeriodo()
    await this.loadLevel()
    await this.loadDataCunetaPecuniarios()
    await this.loadCriterioSubCriterio().catch(() => this.criterios = [])
  }

  selectPeriodo() {
    this.selectednivel = undefined;
    this.proyectos_selected = undefined;
    this.resumen = false;
  }

  async loadResumen() {
    this.procesos = [];
    this.proyectoCurricular = new MatTableDataSource<any>([]);
    this.criteriosTable = [];
    this.tagsObject = structuredClone(TAGS_INSCRIPCION_PROGRAMA);
    this.resumen = !!this.selectednivel;
    if (!this.resumen) {
      return;
    }
    await this.loadCalendario()
  }

  cargarPeriodo() {
    return new Promise((resolve, reject) => {
      this.parametrosService.get('periodo/?query=CodigoAbreviacion:PA&sortby=Id&order=desc&limit=0')
        .subscribe((res: any) => {
          const r = res;
          if (res !== null && r.Status === '200') {
            this.periodo = res.Data.find((p: any) => p.Activo);
            window.localStorage.setItem('IdPeriodo', String(this.periodo['Id']));
            resolve(this.periodo);
            const periodos = <any[]>res['Data'];
            periodos.forEach((element: any) => {
              this.periodos.push(element);
            });
          } else {
            this.popUpManager.showErrorAlert(this.translate.instant('inscripcion.periodo_error'));
            reject(new Error('No se pudo completar cargarPeriodo'));
          }
        },
          (error: HttpErrorResponse) => {
            console.error(error);
            this.popUpManager.showErrorAlert(this.translate.instant('inscripcion.periodo_error'));
            reject(new Error('Falló la petición de cargarPeriodo', { cause: error }));
          });
    });
  }

  loadLevel() {
    return new Promise((resolve, reject) => {
      this.projectService.get('nivel_formacion?limit=0')
        .subscribe((response: any) => {
          if (response !== null || response !== undefined) {
            this.nivel_load = response;
            resolve(response);
          } else {
            this.popUpManager.showErrorAlert(this.translate.instant('ERROR.general'));
            reject(new Error('No se pudo completar loadLevel'));
          }
        },
          (error: HttpErrorResponse) => {
            console.error(error);
            this.popUpManager.showErrorAlert(this.translate.instant('ERROR.general'));
            reject(new Error('Falló la petición de loadLevel', { cause: error }));
          });
    });
  }

  // loadLevel2() {
  //   this.projectService.get('nivel_formacion?limit=0').subscribe(
  //     (response: any) => {
  //       console.log(response)
  //       if (response !== null || response !== undefined) {
  //         this.nivel_load = <any>response;
  //       }
  //     },
  //     error => {
  //       this.popUpManager.showErrorToast(this.translate.instant('ERROR.general'));
  //       this.loading = false;
  //     },
  //   );
  // }

  async loadCalendario() {
    const periodo: any = await this.recuperarPeriodo(this.periodo["Id"]);
    this.nombrePeriodo = periodo.Descripcion
    this.FechaGlobal = periodo.Year
    this.nombreP = periodo.Nombre
    const inicioVigencia = new Date(periodo.InicioVigencia);
    const finVigencia = new Date(periodo.FinVigencia);
    const diferenciaMs = finVigencia.getTime() - inicioVigencia.getTime();
    const semanas = diferenciaMs / (1000 * 60 * 60 * 24 * 7);
    const semanasRedondeadas = Math.floor(semanas);
    this.semanasCalendario = semanasRedondeadas
    await this.loadDatacalendario()
    await this.loadDerechoPecuniarios()
  }

  recuperarPeriodo(idPeriodo: any) {
    return new Promise((resolve, reject) => {
      this.parametrosService.get('periodo/' + idPeriodo)
        .subscribe((response: any) => {
          if (response.Success === true && response.Status === '200') {
            resolve(response.Data);
          } else {
            this.popUpManager.showErrorAlert(this.translate.instant('inscripcion.periodo_error'));
            reject(new Error('No se pudo completar recuperarPeriodo'));
          }
        },
          (error: HttpErrorResponse) => {
            console.error(error);
            this.popUpManager.showErrorAlert(this.translate.instant('inscripcion.periodo_error'));
            reject(new Error('Falló la petición de recuperarPeriodo', { cause: error }));
          });
    });
  }

  async loadDatacalendario() {
    let periodo: any[] = []
    const calendario: any = await this.recuperarCalendarioAcademico();
    const nivel = (this.nivel_load || []).find((n: any) => n.Nombre === this.selectednivel);

    for (const element of calendario) {
      const mismoNivel = (nivel && element.Nivel === nivel.Id) || element.Nombre.includes(this.selectednivel);
      if (element.Activo && this.nombreP == element.Periodo && mismoNivel) {
        periodo.push(element)
      }
    }

    if (periodo.length === 0) {
      this.popUpManager.showAlert(this.translate.instant('GLOBAL.atencion'), this.translate.instant('soporte.sin_calendario'));
      return;
    }
    await this.loadProcessActivity(periodo[0])
  }

  recuperarCalendarioAcademico() {
    return new Promise((resolve, reject) => {
      this.sgaCalendarioMidService.get('calendario-academico/')
        .subscribe((response: any) => {
          if (response.Status === 200) {
            resolve(response.Data)
          } else if (response.Status !== 200) {
            this.popUpManager.showErrorAlert(this.translate.instant('ERROR.invalidResponse'));
            reject(new Error('No se pudo completar recuperarCalendarioAcademico'));
          } else if (!response.data) {
            this.popUpManager.showErrorAlert(this.translate.instant('ERROR.noData'));
            reject(new Error('No se pudo completar recuperarCalendarioAcademico'));
          }
        },
          (error: HttpErrorResponse) => {
            console.error(error);
            this.popUpManager.showErrorAlert(this.translate.instant('ERROR.noData'));
            reject(new Error('Falló la petición de recuperarCalendarioAcademico', { cause: error }));
          });
    });
  }

  async loadProcessActivity(periodo: any) {
    const calendarioPeriodo: any = await this.recuperarCalendarioPeriodo(periodo.Id);
    this.procesos = calendarioPeriodo[0].proceso
    this.proyectosId = JSON.parse(calendarioPeriodo[0].DependenciaId);
    await this.loadProyectosCurriculares(this.proyectosId)
  }

  recuperarCalendarioPeriodo(periodo: any) {
    return new Promise((resolve, reject) => {
      this.sgaCalendarioMidService.get('calendario-academico/v2/' + periodo)
        .subscribe((response: any) => {
          if (response.Status === 200 && response.Success === true) {
            resolve(response.Data)
          } else {
            this.popUpManager.showErrorAlert(this.translate.instant('ERROR.noData'));
            reject(new Error('No se pudo completar recuperarCalendarioPeriodo'));
          }
        },
          (error: HttpErrorResponse) => {
            console.error(error);
            this.popUpManager.showErrorAlert(this.translate.instant('ERROR.noData'));
            reject(new Error('Falló la petición de recuperarCalendarioPeriodo', { cause: error }));
          });
    });
  }

  async loadDerechoPecuniarios() {
    const datosCargados: Concepto[] = [];
    const periodos: any = await this.recuperarPeriodosVG();
    const periodosDelAnio = periodos.filter((periodo: any) => periodo.Year == this.FechaGlobal);

    for (const periodo of periodosDelAnio) {
      const data: any = await this.recuperarDerechosPecunarios(periodo.Id);
      if (Object.keys(data).length > 0 && Object.keys(data[0]).length > 0) {
        datosCargados.push(...data.map((obj: any) => this.construirConcepto(obj)));
      } else {
        this.popUpManager.showAlert('info', this.translate.instant('soporte.no_conceptos'));
      }
      this.derechosPecuniarios = new MatTableDataSource(datosCargados);
      this.derechosPecuniarios.paginator = this.paginator;
    }
  }

  private construirConcepto(obj: any): Concepto {
    const valor = JSON.parse(obj.Valor);
    const concepto = new Concepto();
    concepto.Id = obj.ParametroId.Id;
    concepto.Codigo = obj.ParametroId.CodigoAbreviacion;
    concepto.Nombre = obj.ParametroId.Nombre;
    concepto.FactorId = obj.Id;
    concepto.Factor = valor.NumFactor;
    if (valor.Costo !== undefined) {
      concepto.Costo = valor.Costo;
    }
    return concepto;
  }

  recuperarDerechosPecunarios(id: any) {
    return new Promise((resolve, reject) => {
      this.sgaDerechoPecunarioMidService.get('derechos-pecuniarios/vigencias/' + id)
        .subscribe((response: any) => {
          resolve(response.Data);
        },
          (error: HttpErrorResponse) => {
            console.error(error);
            this.popUpManager.showErrorAlert(this.translate.instant('ERROR.general'));
            reject(new Error('Falló la petición de recuperarDerechosPecunarios', { cause: error }));
          });
    });
  }

  recuperarPeriodosVG() {
    return new Promise((resolve, reject) => {
      this.parametrosService.get('periodo?query=CodigoAbreviacion:VG&limit=0&sortby=Id&order=desc')
        .subscribe((response: any) => {
          if (response.Status === "200" && response.Success === true) {
            resolve(response.Data);
          } else {
            this.popUpManager.showErrorAlert(this.translate.instant('ERROR.general'));
            reject(new Error('No se pudo completar recuperarPeriodosVG'));
          }
        },
          (error: HttpErrorResponse) => {
            console.error(error);
            this.popUpManager.showErrorAlert(this.translate.instant('ERROR.general'));
            reject(new Error('Falló la petición de recuperarPeriodosVG', { cause: error }));
          });
    });
  }

  loadDataCunetaPecuniarios() {
    return new Promise((resolve, reject) => {
      this.parametrosService.get("parametro?query=TipoParametroId:37")
        .subscribe((response: any) => {
          if (response.Status === "200") {
            this.cuentaDerechosPecuniarios = new MatTableDataSource(response.Data)
            resolve(response);
          } else {
            this.popUpManager.showErrorAlert(this.translate.instant('ERROR.general'));
            reject(new Error('No se pudo completar loadDataCunetaPecuniarios'));
          }
        },
          (error: HttpErrorResponse) => {
            console.error(error);
            this.popUpManager.showErrorAlert(this.translate.instant('ERROR.general'));
            reject(new Error('Falló la petición de loadDataCunetaPecuniarios', { cause: error }));
          });
    });
  }

  async loadProyectosCurriculares(proyectosId: any) {
    let data: any = []
    if (!Number.isNaN(this.selectednivel)) {
      const proyectos: any = await this.recuperarProyectosCurriculares();

      for (const proyecto of proyectos) {
        for (const id of proyectosId.proyectos) {
          if (id === proyecto.Id && this.selectednivel == proyecto.NivelFormacionId.Nombre) {
            data.push(proyecto)
          }
        }
      }
      this.proyectoCurricular = new MatTableDataSource(data)
      await this.activeCriterios()
      await this.loadsuite()
    }
  }

  recuperarProyectosCurriculares() {
    return new Promise((resolve, reject) => {
      this.projectService.get('proyecto_academico_institucion?limit=0')
        .subscribe((response: any) => {
          if (response.length > 0) {
            resolve(response);
          } else {
            this.popUpManager.showErrorAlert(this.translate.instant('ERROR.general'));
            reject(new Error('No se pudo completar recuperarProyectosCurriculares'));
          }
        },
          (error: HttpErrorResponse) => {
            console.error(error);
            this.popUpManager.showErrorAlert(this.translate.instant('ERROR.general'));
            reject(new Error('Falló la petición de recuperarProyectosCurriculares', { cause: error }));
          });
    });
  }

  async loadCriterioSubCriterio() {
    this.criterios = [];
    this.subCriterios = []
    const admision: any = await this.recuperarAdmision();
    this.criterios = admision;
  }

  recuperarAdmision() {
    return new Promise((resolve, reject) => {
      this.sgaMidAdmisiones.get('admision/criterio')
        .subscribe((response: any) => {
          if (response.Status === 200 && response.Success === true) {
            resolve(response.Data);
          } else {
            this.popUpManager.showErrorAlert(this.translate.instant('ERROR.general'));
            reject(new Error('No se pudo completar recuperarAdmision'));
          }
        },
          (error: HttpErrorResponse) => {
            console.error(error);
            this.popUpManager.showErrorAlert(this.translate.instant('ERROR.general'));
            reject(new Error('Falló la petición de recuperarAdmision', { cause: error }));
          });
    });
  }

  async activeCriterios() {
    const idsConfigurados = new Set<number>();
    for (const element of this.proyectoCurricular.data) {
      const requisitoPrograma: any = await this.recuperarRequisitoPrograma(element.Id, this.periodo.Id).catch(() => []);
      for (const requisito of requisitoPrograma || []) {
        if (requisito?.RequisitoId?.Id !== undefined) {
          idsConfigurados.add(requisito.RequisitoId.Id);
        }
      }
    }
    this.criteriosTable = this.criterios.filter((criterio: any) => idsConfigurados.has(criterio.Id));
  }

  recuperarRequisitoPrograma(programaId: any, periodoId: any) {
    return new Promise((resolve, reject) => {
      this.evaluacionService.get('requisito_programa_academico?query=Activo:true,ProgramaAcademicoId:' + programaId + ',PeriodoId:' + periodoId + '&limit=0')
        .subscribe((response: any) => {
          resolve(response);
        },
          (error: HttpErrorResponse) => {
            console.error(error);
            this.popUpManager.showErrorAlert(this.translate.instant('ERROR.general'));
            reject(new Error('Falló la petición de recuperarRequisitoPrograma', { cause: error }));
          });
    });
  }

  cargarTipoInscripcion(): any {
    return new Promise((resolve, reject) => {
      this.inscripcionService.get('tipo_inscripcion?query=Activo:true&limit=0')
        .subscribe((response: any) => {
          if (response != null && response.Status != '404'
            && Object.keys(response[0]).length > 0) {
            this.tiposInscrip = response;
            resolve(this.tiposInscrip);
          } else {
            reject(new Error('Respuesta inválida en cargarTipoInscripcion'));
          }
        },
          (error: HttpErrorResponse) => {
            reject(new Error('Falló la petición de cargarTipoInscripcion', { cause: error }));
          });
    });
  }

  async loadsuite() {
    this.tagsObject = structuredClone(TAGS_INSCRIPCION_PROGRAMA);
    const tiposInscripcion = await this.cargarTipoInscripcion()

    for (const element of this.proyectoCurricular.data) {
      for (const inscripcion of tiposInscripcion) {
        const tags: any = await this.recuperarTagsdependencia(this.periodo.Id, element.Id, inscripcion.Id);
        if (Object.keys(tags[0]).length > 0) {
          this.marcarTags(JSON.parse(tags[0].ListaTags));
        }
      }
    }
  }

  private marcarTags(data: any) {
    for (const key in data) {
      if (data.hasOwnProperty(key) && this.tagsObject.hasOwnProperty(key)) {
        const value = data[key];
        if (value.selected) {
          this.tagsObject[key].selected = true;
        }
        if (value.required) {
          this.tagsObject[key].required = true;
        }
      }
    }
  }

  recuperarTagsdependencia(periodoId: any, dependenciaId: any, tipoInscripcionId: any) {
    return new Promise((resolve, reject) => {
      this.evaluacionService.get('tags_por_dependencia?query=Activo:true,PeriodoId:' + periodoId + ',DependenciaId:' + dependenciaId + ',TipoInscripcionId:' + tipoInscripcionId)
        .subscribe((response: any) => {
          if (response != null && response.Status == '200') {
            resolve(response.Data);
          } else {
            this.popUpManager.showAlert(this.translate.instant('soporte.definicion_suite_inscripcion_programa'), this.translate.instant('soporte.no_tiene_suite'));
            reject(new Error('No se pudo completar recuperarTagsdependencia'));
          }
        },
          (error: HttpErrorResponse) => {
            console.error(error);
            this.popUpManager.showErrorAlert(this.translate.instant('ERROR.general'));
            reject(new Error('Falló la petición de recuperarTagsdependencia', { cause: error }));
          });
    });
  }

  cerrar(){
    this.soportehijo.emit(false)
  }
}
