# Autenticación con JWT en Node.js

## **1. Introducción teórica**

**JWT (JSON Web Token)** es un estándar abierto (RFC 7519) que permite transmitir información segura entre dos partes en forma de objeto JSON. Se usa principalmente para **autenticación y autorización** en aplicaciones web.

### **Estructura de un JWT**

Un token JWT consta de **tres partes**, separadas por puntos:

```jsx
HEADER.PAYLOAD.SIGNATURE
```

**Header (Cabecera):**

- Contiene información sobre el tipo de token y el algoritmo de firma.

```jsx
{
    "alg": "HS256",
    "typ": "JWT"
}
```

**Payload (Carga útil):**

- Contiene los datos que queremos transmitir (claims).
- Ejemplo: `uid`, `roles`, `exp` (tiempo de expiración).

```jsx
{
    "uid": "12345",
    "roles": ["profe", "alumno"]
}
```

**Signature (Firma):**

- Se genera usando un **secreto** y el algoritmo indicado en el header.
- Garantiza que el token no haya sido modificado.

### **Ventajas de JWT**

- Stateless: el servidor **no necesita guardar sesiones**.
- Seguro: la firma garantiza integridad.
- Flexible: se pueden incluir roles u otros datos útiles en el payload.
- Fácil de usar en APIs REST.

---

## **2. Flujo de autenticación con JWT**

1. El usuario se autentica enviando sus credenciales al servidor (`POST /login`).
2. El servidor valida las credenciales y genera un **JWT**.
3. El token se envía al cliente, que lo almacena (por ejemplo, en `localStorage` o cookies).
4. Para cada petición protegida, el cliente envía el token en el header (`x-token`).
5. El servidor valida el token y permite o deniega el acceso según los roles.

---

## **3. Ejemplo práctico en Node.js**

### **3.1 Generación de tokens**

En `helpers/generate_jwt.js` tenemos funciones para crear tokens:

```jsx
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
dotenv.config();

export const generarJWT = (uid = '') => {
    return jwt.sign({ uid }, process.env.SECRETORPRIVATEKEY, { expiresIn: '4h' });
}

export const generarJWT_Roles = (uid = '', roles = []) => {
    return jwt.sign({ uid, roles }, process.env.SECRETORPRIVATEKEY, { expiresIn: '4h' });
}
```

- `uid`: identificador del usuario.
- `roles`: arreglo con roles del usuario (`['alumno', 'profe']`).
- `expiresIn`: tiempo de expiración (`h` = horas).

---

### **3.2 Validación de tokens**

En `middlewares/validarJWT.js`:

```jsx
import jwt from 'jsonwebtoken';

export const validarJWT = (req, res, next) => {
    const token = req.header('x-token');
    if (!token) return res.status(401).json({ msg: 'No hay token en la petición.' });

    try {
        const { uid, roles } = jwt.verify(token, process.env.SECRETORPRIVATEKEY);
        req.dniToken = uid;
        req.roles = roles || [];
        next();
    } catch (error) {
        res.status(401).json({ msg: 'Token no válido.' });
    }
}
```

- Se extrae el token de la cabecera.
- Se verifica usando el secreto.
- Se almacenan los datos del payload en `req` para usarlos en los middlewares siguientes.

---

### **3.3 Control de roles**

En `middlewares/validarRoles.js`:

```jsx
export const esProfe = (req, res, next) => {
    if (!req.roles.includes('profe')) return res.status(403).json({ msg: 'No es posible el acceso como profesor.' });
    next();
}

export const esAlumno = (req, res, next) => {
    if (!req.roles.includes('alumno')) return res.status(403).json({ msg: 'No es posible el acceso como alumno.' });
    next();
}
```

- Permite proteger rutas según el rol del usuario.
- Se utiliza junto con `validarJWT` para verificar tanto autenticación como autorización.

---

### **3.4 Uso en rutas**

```jsx
import { Router } from 'express';
import controladorUsuario from '../controllers/userController.js';
import { validarJWT } from '../middlewares/validarJWT.js';
import { esAlumno, esProfe } from '../middlewares/validarRoles.js';

export const router = Router();

// Rutas protegidas
router.get('/', validarJWT, controladorUsuario.usuariosGet);
router.get('/:dni', [validarJWT, esProfe], controladorUsuario.usuarioGet);
router.put('/:dni', validarJWT, controladorUsuario.usuariosPut);
router.delete('/:dni', validarJWT, controladorUsuario.usuariosDelete);
```

- `validarJWT` asegura que el usuario está logueado.
- `esProfe` o `esAlumno` aseguran que el usuario tenga los roles correctos.

---

### **3.5 Login y emisión de token**

En `controllers/authController.js`:

```jsx
export const login = (req, res) => {
    const { dni, clave } = req.body;

    // Supongamos que obtenemos el usuario de la DB
    const usuario = { dni: '12345', roles: ['profe', 'alumno'] };

    if (!usuario) return res.status(401).json({ msg: 'Login incorrecto.' });

    const token = generarJWT_Roles(usuario.dni, usuario.roles);
    res.json({ usuario, token });
}
```

- Se devuelve el token al cliente tras autenticación exitosa.
- El cliente lo usará para acceder a rutas protegidas.

---

## **4. Consideraciones finales**

- **Seguridad:** nunca pongas información sensible en el payload (como contraseñas). Solo identificadores y roles.
- **Expiración:** los tokens deben expirar y, si se desea, se puede implementar un **blacklist** para revocar tokens.
- **Middlewares:** separar responsabilidades (validar JWT vs. validar roles) hace el código más limpio y modular.
- **Uso práctico:** JWT es ideal para APIs REST donde se necesita **autenticación stateless**.

---

## 5. Comparativa: JWT vs Laravel Sanctum

| Característica | JWT (Node.js / Express) | Laravel Sanctum |
| --- | --- | --- |
| **Tipo de token** | JSON Web Token firmado (stateless) | Token personal o sesión basada en cookies |
| **Almacenamiento** | No necesita guardar nada en el servidor (stateless). | Puede usar cookies (stateful) o tokens API en la base de datos. |
| **Seguridad** | Firmado con clave secreta, cualquier modificación invalida el token. | Tokens API se guardan en DB, cookies usan Laravel session para validación. |
| **Expiración** | Controlada en el token (`expiresIn`) | Tokens API pueden tener expiración; cookies usan sesiones con tiempo de expiración. |
| **Autorización por roles** | Se incluye en el payload del token (`roles: ['alumno', 'profe']`) y se valida con middlewares. | Puede usar policies o gates para roles, pero no se incluye en el token. |
| **Revocación de tokens** | Manual: blacklist o cambiar secret. | Fácil: eliminar el token de la DB o cerrar sesión. |
| **Alcance de uso** | Ideal para APIs REST, apps móviles y SPAs. | Ideal para SPAs y APIs integradas con Laravel; funciona con cookies para sesión y CSRF. |
| **Protección CSRF** | No nativa, se necesita implementar token CSRF si se usa con cookies. | Integrado: cuando se usan cookies, Laravel gestiona CSRF automáticamente. |
| **Complejidad de implementación** | Necesita crear middlewares para validar tokens y roles. | Muy fácil: `Sanctum::personalAccessToken()` y middleware `auth:sanctum`. |
| **Dependencia en cliente** | Cliente debe almacenar el token y enviarlo en headers (`x-token` o `Authorization`). | Con cookies no es necesario, el navegador lo envía automáticamente. |
| **Estado** | Stateless: el servidor no guarda sesión. | Stateful (si se usan cookies/sesiones), stateless si se usan tokens API. |

### **JWT en Node.js**

- Cada petición lleva el token en la cabecera `x-token` o `Authorization: Bearer <token>`.
- Middlewares verifican el token y extraen información (`uid`, `roles`) para la autorización.
- Muy flexible y eficiente para APIs REST o apps móviles.
- Necesita lógica extra para revocar tokens antes de su expiración.

### **Laravel Sanctum**

- Permite dos tipos de autenticación:
    1. **Cookies (SPA)**: las sesiones se manejan automáticamente, incluyen protección CSRF.
    2. **Tokens personales (API)**: se guardan en la base de datos, fáciles de revocar.
- Roles y permisos se manejan con **gates y policies**, no dentro del token.
- Ideal para aplicaciones que usan Laravel completo y quieren simplicidad.