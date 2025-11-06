# Orbix Wallet 🚀

Una aplicación de wallet multi-cadena que permite conectarse tanto con **Phantom** (Solana) como con **MetaMask** (Ethereum y redes EVM).

![Orbix Wallet](https://img.shields.io/badge/Orbix-Wallet-blue?style=for-the-badge&logo=ethereum)
![Solana](https://img.shields.io/badge/Solana-Support-green?style=for-the-badge&logo=solana)
![Ethereum](https://img.shields.io/badge/Ethereum-Support-lightgrey?style=for-the-badge&logo=ethereum)

## ✨ Características

- 🦊 **Conexión con MetaMask** - Soporte completo para Ethereum y redes EVM
- 👻 **Conexión with Phantom** - Integración nativa con Solana
- 💰 **Gestión de Balances** - Visualización en tiempo real de saldos
- 🔄 **Envío de Transacciones** - Transferencias fáciles y seguras
- 📱 **Diseño Responsivo** - Funciona perfectamente en móviles y desktop
- 🔒 **Seguro** - No almacena claves privadas, usa las wallets directamente
- 🌐 **Multi-Red** - Soporte para múltiples redes blockchain

## 🛠️ Tecnologías Utilizadas

- **Frontend**: HTML5, CSS3, JavaScript (ES6+)
- **Blockchain**: 
  - Solana Web3.js
  - Ethereum Web3/Ethers.js
- **Build Tool**: Vite
- **Wallets**: MetaMask, Phantom

## 🚀 Inicio Rápido

### Prerrequisitos

- Node.js (v16 o superior)
- npm o yarn
- MetaMask y/o Phantom wallet instaladas

### Instalación

1. **Clonar el repositorio**
```bash
git clone <your-repo-url>
cd orbixwallet
```

2. **Instalar dependencias**
```bash
npm install
```

3. **Ejecutar en modo desarrollo**
```bash
npm run dev
```

4. **Construir para producción**
```bash
npm run build
```

5. **Servir la aplicación**
```bash
npm run serve
```

## 📖 Uso

### Conectar una Wallet

1. Abre la aplicación en tu navegador
2. Selecciona tu wallet preferida:
   - **MetaMask** para Ethereum y redes EVM
   - **Phantom** para Solana
3. Autoriza la conexión en tu wallet
4. ¡Listo! Ya puedes ver tu balance y enviar transacciones

### Enviar Transacciones

1. Una vez conectado, completa el formulario de transacción:
   - **Dirección de destino**: La dirección del receptor
   - **Cantidad**: El monto a enviar
2. Haz clic en \"Enviar\"
3. Confirma la transacción en tu wallet
4. Monitorea el estado en la sección de actividad reciente

## 🏗️ Estructura del Proyecto

```
orbixwallet/
├── index.html              # Archivo HTML principal
├── package.json            # Dependencias y scripts
├── vite.config.js          # Configuración de Vite
├── styles/
│   └── main.css            # Estilos principales
└── js/
    ├── main.js             # Controlador principal
    ├── metamask.js         # Integración con MetaMask
    ├── phantom.js          # Integración con Phantom
    ├── state.js            # Gestión de estado
    └── ui.js               # Controlador de UI
```

## 🔧 API Reference

### MetaMaskWallet

```javascript
const wallet = new MetaMaskWallet();

// Conectar
await wallet.connect();

// Obtener balance
const balance = await wallet.getBalance();

// Enviar transacción
const txHash = await wallet.sendTransaction(to, amount);

// Desconectar
await wallet.disconnect();
```

### PhantomWallet

```javascript
const wallet = new PhantomWallet();

// Conectar
await wallet.connect();

// Obtener balance
const balance = await wallet.getBalance();

// Enviar transacción
const signature = await wallet.sendTransaction(to, amount);

// Desconectar
await wallet.disconnect();
```

## 🌐 Redes Soportadas

### Ethereum (MetaMask)
- Ethereum Mainnet
- Goerli Testnet
- Polygon
- Binance Smart Chain
- Y otras redes EVM compatibles

### Solana (Phantom)
- Solana Mainnet
- Solana Devnet
- Solana Testnet

## 🔒 Seguridad

- ✅ No almacenamos claves privadas
- ✅ Todas las transacciones requieren confirmación del usuario
- ✅ Validación de direcciones antes de enviar
- ✅ Manejo seguro de errores
- ✅ Verificación de balances antes de transacciones

## 🤝 Contribuir

Las contribuciones son bienvenidas. Para cambios importantes:

1. Fork el proyecto
2. Crea una rama para tu feature (`git checkout -b feature/AmazingFeature`)
3. Commit tus cambios (`git commit -m 'Add some AmazingFeature'`)
4. Push a la rama (`git push origin feature/AmazingFeature`)
5. Abre un Pull Request

## 📄 Licencia

Este proyecto está bajo la Licencia MIT. Ver el archivo `LICENSE` para más detalles.

## 🙏 Agradecimientos

- [MetaMask](https://metamask.io/) por su excelente wallet y documentación
- [Phantom](https://phantom.app/) por la integración con Solana
- [Solana Labs](https://solana.com/) por las herramientas de desarrollo
- [Ethereum Foundation](https://ethereum.org/) por el ecosistema Web3

## 📞 Soporte

Si tienes problemas o preguntas:

1. Revisa la documentación
2. Busca en los issues existentes
3. Crea un nuevo issue si no encuentras una solución
4. Contacta al equipo de desarrollo

---

**Hecho con ❤️ por el equipo Orbix**

*Recuerda: Nunca compartas tus claves privadas o frases de recuperación. Esta aplicación nunca te pedirá esa información.*