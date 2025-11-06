/**
 * Phantom Wallet Integration
 * Handles Solana wallet connection, balance checking, and transactions
 */

import { Connection, PublicKey, Transaction, SystemProgram, LAMPORTS_PER_SOL } from '@solana/web3.js';

export class PhantomWallet {
    constructor() {
        this.provider = null;
        this.publicKey = null;
        this.isConnected = false;
        this.connection = new Connection('https://api.mainnet-beta.solana.com'); // Mainnet
        // this.connection = new Connection('https://api.devnet.solana.com'); // Devnet for testing
        this.installUrl = 'https://phantom.app/';
        this.currentNetwork = 'solana';
        this.supportedNetworks = {
            solana: {
                name: 'Solana',
                currency: 'SOL',
                rpcUrl: 'https://api.mainnet-beta.solana.com',
                chain: 'solana'
            },
            ethereum: {
                name: 'Ethereum',
                currency: 'ETH',
                rpcUrl: 'https://eth-mainnet.alchemyapi.io/v2/demo',
                chain: 'ethereum'
            }
        };
        this.tokens = [];
    }

    /**
     * Check if Phantom is installed
     */
    isPhantomInstalled() {
        return window.solana && window.solana.isPhantom;
    }

    /**
     * Get installation instructions
     */
    getInstallationInfo() {
        return {
            title: 'Phantom Wallet no encontrada',
            message: 'Para conectar con Phantom, necesitas instalar la extensión del navegador.',
            downloadText: 'Descargar Phantom',
            url: this.installUrl,
            instructions: [
                '1. Haz clic en "Descargar Phantom"',
                '2. Instala la extensión en tu navegador',
                '3. Crea o importa tu wallet',
                '4. ¡Regresa aquí para conectar!'
            ]
        };
    }

    /**
     * Connect to Phantom wallet
     */
    async connect() {
        if (!this.isPhantomInstalled()) {
            const installInfo = this.getInstallationInfo();
            throw new Error(`${installInfo.title}: ${installInfo.message}`);
        }

        try {
            const response = await window.solana.connect();
            
            if (!response.publicKey) {
                throw new Error('No se pudo obtener la clave pública de Phantom');
            }

            this.provider = window.solana;
            this.publicKey = response.publicKey;
            this.isConnected = true;

            // Listen for disconnect events
            this.provider.on('disconnect', this.handleDisconnect.bind(this));
            this.provider.on('accountChanged', this.handleAccountChanged.bind(this));

            return {
                address: this.publicKey.toString(),
                name: 'Phantom',
                network: 'solana'
            };

        } catch (error) {
            console.error('Error connecting to Phantom:', error);
            throw error;
        }
    }

    /**
     * Disconnect from Phantom
     */
    async disconnect() {
        if (this.provider && this.isConnected) {
            try {
                await this.provider.disconnect();
            } catch (error) {
                console.error('Error disconnecting from Phantom:', error);
            }
        }

        this.provider = null;
        this.publicKey = null;
        this.isConnected = false;

        return true;
    }

    /**
     * Get account balance in SOL
     */
    async getBalance() {
        if (!this.isConnected || !this.publicKey) {
            throw new Error('Wallet no conectada');
        }

        try {
            const balance = await this.connection.getBalance(this.publicKey);
            // Convert from lamports to SOL
            return balance / LAMPORTS_PER_SOL;

        } catch (error) {
            console.error('Error getting balance:', error);
            throw error;
        }
    }

    /**
     * Send SOL transaction
     */
    async sendTransaction(toAddress, amount) {
        if (!this.isConnected || !this.publicKey) {
            throw new Error('Wallet no conectada');
        }

        try {
            // Validate destination address
            let toPubkey;
            try {
                toPubkey = new PublicKey(toAddress);
            } catch (error) {
                throw new Error('Dirección de destino inválida');
            }

            // Convert SOL to lamports
            const lamports = amount * LAMPORTS_PER_SOL;

            // Create transaction
            const transaction = new Transaction().add(
                SystemProgram.transfer({
                    fromPubkey: this.publicKey,
                    toPubkey: toPubkey,
                    lamports: lamports,
                })
            );

            // Get recent blockhash
            const { blockhash } = await this.connection.getRecentBlockhash();
            transaction.recentBlockhash = blockhash;
            transaction.feePayer = this.publicKey;

            // Sign and send transaction
            const signed = await this.provider.signTransaction(transaction);
            const signature = await this.connection.sendRawTransaction(signed.serialize());

            // Wait for confirmation
            await this.connection.confirmTransaction(signature);

            return signature;

        } catch (error) {
            console.error('Error sending transaction:', error);
            throw error;
        }
    }

    /**
     * Get transaction details
     */
    async getTransaction(signature) {
        try {
            const transaction = await this.connection.getTransaction(signature);
            return transaction;
        } catch (error) {
            console.error('Error getting transaction:', error);
            throw error;
        }
    }

    /**
     * Sign message
     */
    async signMessage(message) {
        if (!this.isConnected || !this.provider) {
            throw new Error('Wallet no conectada');
        }

        try {
            const encodedMessage = new TextEncoder().encode(message);
            const signedMessage = await this.provider.signMessage(encodedMessage, 'utf8');
            return signedMessage;
        } catch (error) {
            console.error('Error signing message:', error);
            throw error;
        }
    }

    /**
     * Get recent transactions for the wallet
     */
    async getRecentTransactions(limit = 10) {
        if (!this.isConnected || !this.publicKey) {
            throw new Error('Wallet no conectada');
        }

        try {
            const signatures = await this.connection.getSignaturesForAddress(
                this.publicKey,
                { limit }
            );

            const transactions = await Promise.all(
                signatures.map(async (signatureInfo) => {
                    const tx = await this.connection.getTransaction(signatureInfo.signature);
                    return {
                        signature: signatureInfo.signature,
                        slot: signatureInfo.slot,
                        blockTime: signatureInfo.blockTime,
                        confirmationStatus: signatureInfo.confirmationStatus,
                        transaction: tx
                    };
                })
            );

            return transactions;

        } catch (error) {
            console.error('Error getting recent transactions:', error);
            throw error;
        }
    }

    /**
     * Get network status
     */
    async getNetworkStatus() {
        try {
            const health = await this.connection.getHealth();
            const version = await this.connection.getVersion();
            const recentBlockhash = await this.connection.getRecentBlockhash();

            return {
                health,
                version,
                recentBlockhash: recentBlockhash.blockhash,
                feeCalculator: recentBlockhash.feeCalculator
            };

        } catch (error) {
            console.error('Error getting network status:', error);
            throw error;
        }
    }

    /**
     * Estimate transaction fee
     */
    async estimateTransactionFee(transaction) {
        try {
            const feeCalculator = await this.connection.getFeeCalculatorForBlockhash(
                transaction.recentBlockhash
            );

            if (feeCalculator.value) {
                return feeCalculator.value.lamportsPerSignature;
            }

            return 5000; // Default fee in lamports
        } catch (error) {
            console.error('Error estimating transaction fee:', error);
            return 5000; // Default fee
        }
    }

    /**
     * Event Handlers
     */
    handleDisconnect() {
        this.publicKey = null;
        this.isConnected = false;
        window.dispatchEvent(new CustomEvent('walletDisconnected', { 
            detail: { wallet: 'Phantom' } 
        }));
    }

    handleAccountChanged(publicKey) {
        if (publicKey) {
            this.publicKey = publicKey;
            window.dispatchEvent(new CustomEvent('walletAccountChanged', { 
                detail: { wallet: 'Phantom', account: publicKey.toString() } 
            }));
        } else {
            this.handleDisconnect();
        }
    }

    /**
     * Format address for display
     */
    formatAddress(address) {
        if (!address) return '';
        return `${address.slice(0, 8)}...${address.slice(-8)}`;
    }

    /**
     * Validate Solana address
     */
    isValidAddress(address) {
        try {
            new PublicKey(address);
            return true;
        } catch (error) {
            return false;
        }
    }

    /**
     * Convert lamports to SOL
     */
    lamportsToSol(lamports) {
        return lamports / LAMPORTS_PER_SOL;
    }

    /**
     * Convert SOL to lamports
     */
    solToLamports(sol) {
        return sol * LAMPORTS_PER_SOL;
    }

    /**
     * Get supported networks
     */
    getSupportedNetworks() {
        return this.supportedNetworks;
    }

    /**
     * Switch network
     */
    async switchNetwork(networkKey) {
        if (!this.supportedNetworks[networkKey]) {
            throw new Error('Red no soportada');
        }

        this.currentNetwork = networkKey;
        const network = this.supportedNetworks[networkKey];

        if (networkKey === 'solana') {
            this.connection = new Connection(network.rpcUrl);
        }

        // Trigger network change event
        window.dispatchEvent(new CustomEvent('walletNetworkChanged', {
            detail: { 
                wallet: 'Phantom', 
                network: networkKey,
                networkInfo: network
            }
        }));

        return network;
    }

    /**
     * Get current network info
     */
    getCurrentNetwork() {
        return this.supportedNetworks[this.currentNetwork];
    }

    /**
     * Get tokens for current network
     */
    async getTokens() {
        if (!this.isConnected || !this.publicKey) {
            throw new Error('Wallet no conectada');
        }

        try {
            const tokens = [];
            
            if (this.currentNetwork === 'solana') {
                // Get SOL balance
                const solBalance = await this.getBalance();
                tokens.push({
                    symbol: 'SOL',
                    name: 'Solana',
                    balance: solBalance,
                    decimals: 9,
                    address: 'native',
                    logoURI: 'https://raw.githubusercontent.com/solana-labs/token-list/main/assets/mainnet/So11111111111111111111111111111111111111112/logo.png'
                });

                // Get SPL tokens (simplified - in production you'd use proper token detection)
                // This is a mock implementation
                const mockTokens = [
                    { symbol: 'USDC', name: 'USD Coin', balance: 0, decimals: 6 },
                    { symbol: 'RAY', name: 'Raydium', balance: 0, decimals: 6 },
                    { symbol: 'SRM', name: 'Serum', balance: 0, decimals: 6 }
                ];

                tokens.push(...mockTokens);
            } else if (this.currentNetwork === 'ethereum') {
                // Mock Ethereum tokens
                const ethTokens = [
                    { symbol: 'ETH', name: 'Ethereum', balance: 0, decimals: 18, address: 'native' },
                    { symbol: 'USDC', name: 'USD Coin', balance: 0, decimals: 6 },
                    { symbol: 'USDT', name: 'Tether', balance: 0, decimals: 6 }
                ];
                tokens.push(...ethTokens);
            }

            this.tokens = tokens;
            return tokens;

        } catch (error) {
            console.error('Error getting tokens:', error);
            throw error;
        }
    }

    /**
     * Get portfolio summary
     */
    async getPortfolioSummary() {
        try {
            const tokens = await this.getTokens();
            
            // Mock USD values (in production, fetch from price API)
            const mockPrices = {
                SOL: 20,
                ETH: 2000,
                USDC: 1,
                USDT: 1,
                RAY: 0.5,
                SRM: 0.1
            };

            let totalValue = 0;
            const portfolioTokens = tokens.map(token => {
                const price = mockPrices[token.symbol] || 0;
                const value = token.balance * price;
                totalValue += value;

                return {
                    ...token,
                    price,
                    value,
                    change24h: Math.random() * 20 - 10 // Mock 24h change
                };
            });

            return {
                totalValue,
                tokens: portfolioTokens,
                network: this.getCurrentNetwork()
            };

        } catch (error) {
            console.error('Error getting portfolio summary:', error);
            throw error;
        }
    }

    /**
     * Get DeFi positions (mock)
     */
    async getDeFiPositions() {
        if (this.currentNetwork === 'solana') {
            return [
                {
                    protocol: 'Raydium',
                    type: 'Liquidity Pool',
                    tokens: ['SOL', 'USDC'],
                    value: 150.50,
                    apy: 12.5
                },
                {
                    protocol: 'Marinade',
                    type: 'Staking',
                    tokens: ['SOL'],
                    value: 45.20,
                    apy: 6.8
                }
            ];
        } else {
            return [
                {
                    protocol: 'Uniswap',
                    type: 'Liquidity Pool',
                    tokens: ['ETH', 'USDC'],
                    value: 320.75,
                    apy: 15.2
                }
            ];
        }
    }

    /**
     * Get NFTs (mock)
     */
    async getNFTs() {
        if (this.currentNetwork === 'solana') {
            return [
                {
                    name: 'Solana Monkey #1234',
                    collection: 'Solana Monkey Business',
                    image: 'https://via.placeholder.com/150',
                    floorPrice: 2.5
                },
                {
                    name: 'DeGods #5678',
                    collection: 'DeGods',
                    image: 'https://via.placeholder.com/150',
                    floorPrice: 15.0
                }
            ];
        } else {
            return [
                {
                    name: 'Bored Ape #9999',
                    collection: 'Bored Ape Yacht Club',
                    image: 'https://via.placeholder.com/150',
                    floorPrice: 50.0
                }
            ];
        }
    }

    /**
     * Get recent activity
     */
    async getRecentActivity() {
        try {
            if (this.currentNetwork === 'solana') {
                return await this.getRecentTransactions(10);
            } else {
                // Mock Ethereum activity
                return [
                    {
                        signature: '0x1234...5678',
                        type: 'send',
                        address: '0xabcd...efgh',
                        amount: 0.5,
                        currency: 'ETH',
                        timestamp: Date.now() - 300000,
                        status: 'confirmed'
                    }
                ];
            }
        } catch (error) {
            console.error('Error getting recent activity:', error);
            return [];
        }
    }
}