import {response,request} from 'express';
import {Conexion} from '../database/Conexion.js';
import {generarJWT, generarJWT_Roles} from '../helpers/generate_jwt.js'


export const login =  (req, res = response) => {
    const {dni, clave} = req.body;
    try{
        //Verificar si existe el usuario.
        const conx = new Conexion();
        const u = conx.getUsuarioRegistrado(dni, clave)    
            .then( usu => {
                //console.log('Usuario correcto!  ' + usu[0].dni);
                const token = generarJWT(usu[0].dni)
                //const token = generarJWT_Roles(usu[0].dni, ['profe', 'alumno'])
                //const token = generarJWT_Roles(usu[0].dni, ['alumno'])
                console.log(usu)
                console.log(token);
                res.status(200).json({usu, token});
            })
            .catch( err => {
                console.log('‼️ No hay registro de ese usuario.');
                res.status(500).json({'msg':'Login incorrecto.'});
            });
            

        //res.status(200).json({'msg':'Login ok', dni, clave});
    }
    catch(error){
        console.log(error);
        res.status(500).json({'msg':'Error en el servidor.'});
    }
    
}

