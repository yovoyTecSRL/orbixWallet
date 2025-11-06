# Security Policy

## Supported Versions

We release patches for security vulnerabilities. Which versions are eligible for receiving such patches depends on the CVSS v3.0 Rating:

| Version | Supported          |
| ------- | ------------------ |
| 1.0.x   | :white_check_mark: |

## Reporting a Vulnerability

If you discover a security vulnerability within Orbix Wallet, please send an email to security@orbix.dev. All security vulnerabilities will be promptly addressed.

Please do not disclose security-related issues publicly until they have been handled by our team.

### What to include in your report:

1. A description of the vulnerability
2. Steps to reproduce the issue
3. Possible impact of the vulnerability
4. Any suggested fixes or mitigations

## Security Considerations

### Wallet Security
- This application never stores private keys or seed phrases
- All transactions require user confirmation through the connected wallet
- Address validation is performed before sending transactions
- Balance verification prevents overdraft attempts

### Network Security
- All blockchain interactions use secure RPC endpoints
- Transaction data is validated on both client and blockchain level
- Error handling prevents information leakage

### Client-Side Security
- Input validation on all user inputs
- XSS protection through proper output encoding
- No eval() or similar dangerous functions used
- Secure random number generation where applicable

## Best Practices for Users

1. **Always verify transaction details** before confirming in your wallet
2. **Keep your wallet software updated** to the latest versions
3. **Never share your private keys or seed phrases** with anyone
4. **Use hardware wallets** for large amounts when possible
5. **Verify the website URL** to avoid phishing attempts
6. **Keep your browser updated** for latest security patches

## Bug Bounty Program

We currently do not offer a formal bug bounty program, but we appreciate responsible disclosure of security issues and will acknowledge researchers who help improve our security.

## Security Updates

Security updates will be released as soon as possible after a vulnerability is confirmed. Users will be notified through:

- GitHub releases
- Project documentation updates
- Direct communication if critical

## Contact

For security-related concerns, contact us at:
- Email: security@orbix.dev
- Create a private issue on GitHub (if repository supports it)

Thank you for helping keep Orbix Wallet secure!