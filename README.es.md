# LinPlotAtools CLI

**LinPlotAtools CLI** es una herramienta de línea de comandos para leer y
actualizar la configuración de plotters compatibles mediante TCP.

[Read this README in English](README.md).

## Para qué sirve

La herramienta permite consultar el estado y gestionar la configuración del
plotter desde una terminal, para poder hacerlo de forma automatizada sin
depender exclusivamente de una aplicación gráfica del fabricante. Los cambios
se pueden preparar y revisar primero como una simulación; para enviarlos al
plotter hay que indicar explícitamente la opción `--apply`.

Está dirigida a operadores y técnicos de plotters que necesiten consultar o
ajustar su configuración, así como a desarrolladores que trabajen en
protocolos de plotter y herramientas de línea de comandos.

El proyecto se creó para ofrecer una forma transparente y automatizable de
consultar y controlar la configuración del plotter. Los detalles no
verificados del protocolo no se consideran funcionalidades compatibles.

## Perfiles soportados

- **SenYang** (`senyang`)
  - **Cabezal de impresión:** XP600 (`xp600`)
    - **Protocolo:** `driver_SYA_v4.4`

## Herramientas y tecnologías

- **Bun** — entorno de ejecución JavaScript/TypeScript, gestor de paquetes,
  ejecutor de pruebas y compilador. El proyecto se inició con Bun v1.5.0.
- **TypeScript** — lenguaje de la aplicación, configurado en modo estricto.
- **Wireshark** y **tshark** — utilizados para capturar el protocolo y analizar
  los datos TCP, según se describe en las
  [notas del protocolo XP600](docs/protocols/TCP_PROTOCOL_senyang_xp600.md).

La CLI puede mostrar resultados en JSON (formato predeterminado), TOML o texto
plano. Actualmente `package.json` no define un comando específico de formato
de código.

## Funcionamiento técnico simplificado

1. La CLI procesa las opciones y, si existe, la configuración local
   `linplotatools.toml`. Las opciones de conexión de la línea de comandos
   prevalecen sobre los valores guardados.
2. La combinación seleccionada de placa y cabezal se resuelve mediante un
   perfil de hardware registrado estáticamente. El perfil proporciona los
   comandos del protocolo y el decodificador.
3. El motor compartido intercambia tramas del protocolo con el plotter por TCP
   y devuelve los resultados decodificados. Para escribir la configuración,
   construye la trama e informa los valores decodificados y los bytes que
   cambiarían.
4. El comando `set` funciona como simulación por defecto. Añade `--apply` para
   enviar la trama generada al plotter.

Consulta [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) para conocer los límites
de extensión y la
[especificación del protocolo](docs/protocols/TCP_PROTOCOL_senyang_xp600.md)
para los detalles documentados de las tramas.

## Requisitos

- Tener instalado [Bun](https://bun.com).
- Para usar `read` y enviar cambios en vivo con `set`, disponer de un plotter
  accesible por red con una combinación compatible de placa y cabezal.

## Instalar y ejecutar desde el código fuente

Instala las dependencias:

```bash
bun install
```

Consulta los perfiles de hardware compatibles:

```bash
bun run main.ts profiles
```

Inicializa la configuración local (la dirección predeterminada del plotter es
`196.12.0.25:4000`):

```bash
bun run main.ts config init --board senyang --head xp600
```

Lee el plotter configurado:

```bash
bun run main.ts read
```

Prepara un cambio de configuración sin enviarlo:

```bash
bun run main.ts set --dir "Bidi." --soft Mid --speed Speed2
```

Revisa el resultado de la simulación antes de aplicar cambios. Para enviar la
configuración al plotter, añade explícitamente `--apply`:

```bash
bun run main.ts set --dir "Bidi." --soft Mid --speed Speed2 --apply
```

Ejecuta `bun run main.ts help` para consultar los comandos y las opciones de
conexión disponibles. El comando `config` admite `init`, `set` y `show`; el
archivo local se guarda junto al punto de entrada TypeScript al ejecutarlo
desde el código fuente, o junto al ejecutable compilado.

## Pruebas y verificación de tipos

```bash
bun test
bun run typecheck
```

## Compilar un ejecutable independiente

El repositorio define destinos de compilación AOT de Bun por plataforma:

```bash
bun run build:linux
bun run build:windows
bun run build:macos
```

Los destinos generan ejecutables para Linux x64, Windows x64 y macOS ARM64
dentro de `dist/release/`. Ejecuta el destino correspondiente a la plataforma
para la que quieras compilar.

## Contribuir

Las contribuciones son bienvenidas. Para proponer un cambio acotado:

1. Abre primero una incidencia para nuevas funcionalidades o cambios que
   afecten el comportamiento del protocolo.
2. Respeta los
   [límites de arquitectura documentados](docs/ARCHITECTURE.md). El nuevo
   hardware requiere un perfil verificado y una implementación del protocolo;
   no deduzcas campos no documentados ni sobrescribas bytes desconocidos de
   las tramas.
3. Añade o actualiza pruebas específicas cuando cambie el comportamiento.
   Antes de enviar los cambios, ejecuta `bun test`, `bun run typecheck` y el
   destino `bun run build:*` pertinente.
4. Actualiza `README.md` y `README.es.md` cuando cambien las instrucciones
   para usuarios. Documenta el protocolo solo a partir de comportamiento
   observado o verificado.
5. Envía un pull request que describa la motivación, el cambio de
   comportamiento y las verificaciones realizadas.

### Contribuciones asistidas por IA

Si utilizas un asistente de IA, usa las skills pertinentes de
[robert-hoffmann/uncle-bob](https://github.com/robert-hoffmann/uncle-bob)
durante la contribución. Revisa y prueba personalmente los cambios generados y
no aceptes detalles inventados o no verificados sobre el protocolo del
hardware.
