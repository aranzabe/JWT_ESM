import { Router } from 'express';
import controladorUsuario from '../controllers/userController.js'
export const router = Router();

import {validarJWT} from "../middlewares/validarJWT.js";
import {esAlumno, esProfe} from "../middlewares/validarRoles.js";

//El segundo parámetro (optativo) son los middlewares.
//Sin roles en el payload.
router.get('/', validarJWT, controladorUsuario.usuariosGet);
router.get('/:dni', validarJWT, controladorUsuario.usuarioGet);
router.post('/', controladorUsuario.usuariosPost);
router.put('/:dni', validarJWT, controladorUsuario.usuariosPut);
router.delete('/:dni', validarJWT ,controladorUsuario.usuariosDelete);


//Con roles en el payload del token.
// router.get('/', validarJWT, controladorUsuario.usuariosGet);
// router.get('/:dni', [validarJWT, esProfe], controladorUsuario.usuarioGet);
// router.post('/', controladorUsuario.usuariosPost);
// router.put('/:dni', [validarJWT], controladorUsuario.usuariosPut);
// router.delete('/:dni', [validarJWT] ,controladorUsuario.usuariosDelete);

