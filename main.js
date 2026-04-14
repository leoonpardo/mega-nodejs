
const { Storage } = require('megajs');
const fs = require('fs');
const readline = require('readline');

async function preguntar(prompt) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });
  return new Promise(resolve => rl.question(prompt, ans => {
    rl.close();
    resolve(ans);
  }));
}

async function descargarArchivo() {
  // 1. Pedir credenciales al usuario
  const email = await preguntar("Correo MEGA: ");
  const password = await preguntar("Contraseña MEGA: ");

  // 2. Conectar a MEGA
  const storage = await new Storage({ email, password }).ready;

  // 3. Buscar archivo
  const archivo = storage.root.children.find(f => f.name === 'dataOnline.json');

  if (archivo) {
    console.log(`Leyendo contenido de: ${archivo.name}...\n`);

    let contenido = "";
    const stream = archivo.download();

    stream.on('data', chunk => {
      contenido += chunk.toString();
    });

    stream.on('end', () => {
      try {
        const jsonData = JSON.parse(contenido);
        // Mostrar solo las claves principales
        console.log("Claves encontradas en el JSON:");
        console.log(Object.keys(jsonData).join("\n"));
      } catch (err) {
        console.error("Error al parsear JSON:", err);
      }
    });            
  } else {
    console.log('No se encontró el archivo.');
  }
}

descargarArchivo().catch(console.error);
