# HomeFix React + TypeScript

Conversión de las interfaces HTML de HomeFix a React con TypeScript. Las pantallas conservan la idea visual original: acceso/registro, inicio (dashboard) y perfil. El README original define HomeFix como una plataforma que conecta empleadores y trabajadores y contempla gestión de perfiles y autenticación.

## Flujo conectado
1. `/acceso` — registro e inicio de sesión.
2. Al registrarse, los datos quedan guardados en `localStorage` y el usuario entra al inicio.
3. `/inicio` — dashboard personalizado según el rol.
4. `/perfil` — muestra los mismos datos registrados y permite editarlos.
5. Cerrar sesión devuelve a `/acceso`.
6. Rutas protegidas impiden entrar al dashboard/perfil sin autenticación.

## Datos de registro
Nombre, apellido, tipo y número de documento, fecha de nacimiento, teléfono, correo, ciudad, dirección, rol, especialidad/experiencia para trabajador o servicio para empleador y contraseña.

## Ejecutar
```bash
npm install
npm run dev
```

## Producción
```bash
npm run build
```

> Para conectar posteriormente con FastAPI/PostgreSQL real, reemplaza las operaciones de `AuthContext` por llamadas `fetch`/Axios a la API. El proyecto actual funciona sin backend para que puedas probar todo el flujo inmediatamente.


## Instalación de dependencias

Este frontend usa React + TypeScript + Vite. No requiere `requirements.txt`. Para instalar las dependencias:

```bash
npm install
```

Para iniciar el proyecto:

```bash
npm run dev
```

## Corrección de pantalla en blanco

Se corrigió `src/pages/Auth.tsx`: el componente `Field` usaba `maxLength` y `placeholder` sin recibirlos en la desestructuración de props, lo que provocaba un `ReferenceError` durante el render y dejaba `/acceso` en blanco. Ahora ambas props están correctamente desestructuradas.


### Solución de pantalla en blanco

La pantalla de acceso requiere que todas las dependencias estén instaladas. Usa una terminal en esta carpeta:

```bash
npm install
npm run dev
```

Si el navegador quedó abierto con una versión anterior, recarga con `Ctrl+F5`.
