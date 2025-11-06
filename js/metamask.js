/**
 * MetaMask Wallet Integration
 * Handles Ethereum wallet connection, balance checking, and transactions
 */

export class MetaMaskWallet {
    constructor() {
        this.provider = null;
        this.account = null;
        this.chainId = null;
        this.isConnected = false;
    }

    /**
     * Check if MetaMask is installed
     */
    isMetaMaskInstalled() {
        return typeof window.ethereum !== 'undefined' && window.ethereum.isMetaMask;
    }

    /**
     * Connect to MetaMask wallet
     */
    async connect() {
        if (!this.isMetaMaskInstalled()) {
            throw new Error('MetaMask no está instalado. Por favor instala MetaMask para continuar.');
        }

        try {
            // Request account access
            const accounts = await window.ethereum.request({
                method: 'eth_requestAccounts'
            });

            if (accounts.length === 0) {
                throw new Error('No se encontraron cuentas en MetaMask');
            }

            this.provider = window.ethereum;
            this.account = accounts[0];
            this.isConnected = true;

            // Get chain ID
            this.chainId = await window.ethereum.request({
                method: 'eth_chainId'
            });

            // Listen for account changes
            this.provider.on('accountsChanged', this.handleAccountsChanged.bind(this));
            this.provider.on('chainChanged', this.handleChainChanged.bind(this));
            this.provider.on('disconnect', this.handleDisconnect.bind(this));

            return {
                address: this.account,
                chainId: this.chainId,
                name: 'MetaMask'
            };

        } catch (error) {
            console.error('Error connecting to MetaMask:', error);
            throw error;
        }
    }

    /**
     * Disconnect from MetaMask
     */
    async disconnect() {
        if (this.provider) {
            // Remove event listeners
            this.provider.removeAllListeners('accountsChanged');
            this.provider.removeAllListeners('chainChanged');
            this.provider.removeAllListeners('disconnect');
        }

        this.provider = null;
        this.account = null;
        this.chainId = null;
        this.isConnected = false;

        return true;
    }

    /**
     * Get account balance in ETH
     */
    async getBalance() {
        if (!this.isConnected || !this.account) {
            throw new Error('Wallet no conectada');
        }

        try {
            const balance = await window.ethereum.request({
                method: 'eth_getBalance',
                params: [this.account, 'latest']
            });

            // Convert from Wei to ETH
            const ethBalance = parseInt(balance, 16) / Math.pow(10, 18);
            return ethBalance;

        } catch (error) {
            console.error('Error getting balance:', error);
            throw error;
        }
    }

    /**
     * Send ETH transaction
     */
    async sendTransaction(to, amount) {
        if (!this.isConnected || !this.account) {
            throw new Error('Wallet no conectada');
        }

        try {
            // Convert ETH to Wei
            const amountInWei = '0x' + (amount * Math.pow(10, 18)).toString(16);

            const transactionParameters = {
                to: to,
                from: this.account,
                value: amountInWei,
                gas: '0x5208', // 21000 gas for simple ETH transfer
            };

            const txHash = await window.ethereum.request({
                method: 'eth_sendTransaction',
                params: [transactionParameters],
            });

            return txHash;

        } catch (error) {
            console.error('Error sending transaction:', error);
            throw error;
        }
    }

    /**
     * Get transaction details
     */
    async getTransaction(txHash) {
        try {
            const tx = await window.ethereum.request({
                method: 'eth_getTransactionByHash',
                params: [txHash]
            });

            return tx;
        } catch (error) {
            console.error('Error getting transaction:', error);
            throw error;
        }
    }

    /**
     * Switch to a specific network
     */
    async switchNetwork(chainId) {
        try {
            await window.ethereum.request({
                method: 'wallet_switchEthereumChain',
                params: [{ chainId: chainId }],
            });
        } catch (switchError) {
            console.error('Error switching network:', switchError);
            throw switchError;
        }
    }

    /**
     * Get network information
     */
    getNetworkInfo() {
        const networks = {
            '0x1': { name: 'Ethereum Mainnet', currency: 'ETH' },
            '0x3': { name: 'Ropsten Testnet', currency: 'ETH' },
            '0x4': { name: 'Rinkeby Testnet', currency: 'ETH' },
            '0x5': { name: 'Goerli Testnet', currency: 'ETH' },
            '0x89': { name: 'Polygon Mainnet', currency: 'MATIC' },
            '0x38': { name: 'BSC Mainnet', currency: 'BNB' }
        };

        return networks[this.chainId] || { name: 'Unknown Network', currency: 'ETH' };
    }

    /**
     * Event Handlers
     */
    handleAccountsChanged(accounts) {
        if (accounts.length === 0) {
            this.disconnect();
            window.dispatchEvent(new CustomEvent('walletDisconnected', { 
                detail: { wallet: 'MetaMask' } 
            }));
        } else {
            this.account = accounts[0];
            window.dispatchEvent(new CustomEvent('walletAccountChanged', { 
                detail: { wallet: 'MetaMask', account: this.account } 
            }));
        }
    }

    handleChainChanged(chainId) {
        this.chainId = chainId;
        window.dispatchEvent(new CustomEvent('walletChainChanged', { 
            detail: { wallet: 'MetaMask', chainId: chainId } 
        }));
    }

    handleDisconnect() {
        this.disconnect();
        window.dispatchEvent(new CustomEvent('walletDisconnected', { 
            detail: { wallet: 'MetaMask' } 
        }));
    }

    /**
     * Format address for display
     */
    formatAddress(address) {
        if (!address) return '';
        return `${address.slice(0, 6)}...${address.slice(-4)}`;
    }

    /**
     * Validate Ethereum address
     */
    isValidAddress(address) {
        return /^0x[a-fA-F0-9]{40}$/.test(address);
    }

    /**
     * Get supported networks
     */
    getSupportedNetworks() {
        return {
            ethereum: {
                name: 'Ethereum',
                currency: 'ETH',
                chainId: '0x1',
                chain: 'ethereum'
            },
            polygon: {
                name: 'Polygon',
                currency: 'MATIC',
                chainId: '0x89',
                chain: 'polygon'
            },
            bsc: {
                name: 'BSC',
                currency: 'BNB',
                chainId: '0x38',
                chain: 'bsc'
            }
        };
    }

    /**
     * Get current network info
     */
    getCurrentNetwork() {
        const networks = this.getSupportedNetworks();
        for (const [key, net] of Object.entries(networks)) {
            if (net.chainId === this.chainId) {
                return net;
            }
        }
        return networks.ethereum;
    }

    /**
     * Switch network
     */
    async switchNetwork(networkKey) {
        const networks = this.getSupportedNetworks();
        if (!networks[networkKey]) {
            throw new Error('Red no soportada');
        }

        const network = networks[networkKey];
        this.chainId = network.chainId;

        try {
            await window.ethereum.request({
                method: 'wallet_switchEthereumChain',
                params: [{ chainId: network.chainId }],
            });
        } catch (error) {
            console.error('Error switching network:', error);
        }

        window.dispatchEvent(new CustomEvent('walletNetworkChanged', {
            detail: { 
                wallet: 'MetaMask', 
                network: networkKey,
                networkInfo: network
            }
        }));

        return network;
    }

    /**
     * Get tokens for current network (mock data)
     */
    async getTokens() {
        if (!this.isConnected || !this.account) {
            throw new Error('Wallet no conectada');
        }

        try {
            const balance = await this.getBalance();
            const tokens = [];

            const currentNetwork = this.getCurrentNetwork();

            // Add native token
            tokens.push({
                symbol: currentNetwork.currency,
                name: currentNetwork.name,
                balance: balance,
                decimals: 18,
                address: 'native',
                logoURI: `https://wallet-asset.matic.network/img/tokens/eth.svg`
            });

            // Add mock ERC-20 tokens based on network
            const mockTokensByNetwork = {
                ethereum: [
                    { symbol: 'USDC', name: 'USD Coin', balance: 0, decimals: 6 },
                    { symbol: 'USDT', name: 'Tether', balance: 0, decimals: 6 },
                    { symbol: 'DAI', name: 'Dai', balance: 0, decimals: 18 }
                ],
                polygon: [
                    { symbol: 'USDC', name: 'USD Coin', balance: 0, decimals: 6 },
                    { symbol: 'USDT', name: 'Tether', balance: 0, decimals: 6 },
                    { symbol: 'WETH', name: 'Wrapped ETH', balance: 0, decimals: 18 }
                ],
                bsc: [
                    { symbol: 'BUSD', name: 'Binance USD', balance: 0, decimals: 18 },
                    { symbol: 'USDT', name: 'Tether', balance: 0, decimals: 18 },
                    { symbol: 'WETH', name: 'Wrapped ETH', balance: 0, decimals: 18 }
                ]
            };

            const networkKey = Object.keys(this.getSupportedNetworks()).find(
                key => this.getSupportedNetworks()[key].chainId === this.chainId
            ) || 'ethereum';

            const mockTokens = mockTokensByNetwork[networkKey] || mockTokensByNetwork.ethereum;
            tokens.push(...mockTokens);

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

            const mockPrices = {
                ETH: 2000,
                MATIC: 0.8,
                BNB: 300,
                USDC: 1,
                USDT: 1,
                DAI: 1,
                BUSD: 1,
                WETH: 2000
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
                    change24h: Math.random() * 20 - 10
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
        const networkKey = Object.keys(this.getSupportedNetworks()).find(
            key => this.getSupportedNetworks()[key].chainId === this.chainId
        ) || 'ethereum';

        if (networkKey === 'ethereum') {
            return [
                {
                    protocol: 'Uniswap',
                    type: 'Liquidity Pool',
                    tokens: ['ETH', 'USDC'],
                    value: 450.75,
                    apy: 18.5
                },
                {
                    protocol: 'Aave',
                    type: 'Lending',
                    tokens: ['ETH'],
                    value: 200.50,
                    apy: 3.2
                }
            ];
        } else if (networkKey === 'polygon') {
            return [
                {
                    protocol: 'QuickSwap',
                    type: 'Liquidity Pool',
                    tokens: ['MATIC', 'USDC'],
                    value: 320.00,
                    apy: 25.0
                },
                {
                    protocol: 'Aave',
                    type: 'Lending',
                    tokens: ['MATIC'],
                    value: 150.25,
                    apy: 8.5
                }
            ];
        } else {
            return [
                {
                    protocol: 'PancakeSwap',
                    type: 'Liquidity Pool',
                    tokens: ['BNB', 'BUSD'],
                    value: 600.00,
                    apy: 22.0
                }
            ];
        }
    }

    /**
     * Get NFTs (mock)
     */
    async getNFTs() {
        return [
            {
                name: 'OpenSea NFT #001',
                collection: 'Mixed Collection',
                image: 'https://via.placeholder.com/150',
                floorPrice: 0.5
            },
            {
                name: 'OpenSea NFT #002',
                collection: 'Mixed Collection',
                image: 'https://via.placeholder.com/150',
                floorPrice: 0.75
            }
        ];
    }

    /**
     * Get recent activity
     */
    async getRecentActivity() {
        return [
            {
                signature: '0x1234...5678',
                type: 'send',
                address: '0xabcd...efgh',
                amount: 0.5,
                currency: this.getCurrentNetwork().currency,
                timestamp: Date.now() - 300000,
                status: 'confirmed'
            },
            {
                signature: '0x2345...6789',
                type: 'receive',
                address: '0xijkl...mnop',
                amount: 1.0,
                currency: this.getCurrentNetwork().currency,
                timestamp: Date.now() - 600000,
                status: 'confirmed'
            }
        ];
    }
}