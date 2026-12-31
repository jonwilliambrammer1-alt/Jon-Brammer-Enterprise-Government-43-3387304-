export type OsiLayerNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export type TcpIpLayer = 'Link' | 'Internet' | 'Transport' | 'Application';

export type SecurityPosture = 'encrypted' | 'authenticated' | 'plaintext' | 'legacy';

export type ProtocolPolicyAction = 'enforce' | 'audit' | 'block';

export type PolicyPresetId = 'hardened' | 'zero-trust' | 'browser-native' | 'reference';

export interface NetworkProtocol {
  id: string;
  acronym: string;
  name: string;
  osiLayer: OsiLayerNumber;
  tcpIpLayer: TcpIpLayer;
  category: string;
  ports: string;
  transport: string;
  rfc: string;
  securityStatus: SecurityPosture;
  browserNative: boolean;
  secureAlternative?: string;
  summary: string;
  hardeningGuidance: string;
}

export interface OsiLayerMeta {
  layer: OsiLayerNumber;
  name: string;
  pdu: string;
  tcpIpLayer: TcpIpLayer;
  role: string;
}

export interface ProtocolFilter {
  query?: string;
  osiLayer?: OsiLayerNumber | 'all';
  securityStatus?: SecurityPosture | 'all';
  browserNativeOnly?: boolean;
  policyAction?: ProtocolPolicyAction | 'all';
}

export interface ProtocolSummary {
  total: number;
  enforced: number;
  audited: number;
  blocked: number;
  encryptedCount: number;
  authenticatedCount: number;
  plaintextCount: number;
  legacyCount: number;
  browserNativeCount: number;
  encryptedCoveragePct: number;
  legacyBlockedPct: number;
}

export interface EncapsulationLayer {
  layer: OsiLayerNumber;
  layerName: string;
  pdu: string;
  protocol: string;
  securityNote: string;
  protected: boolean;
}

export const NETWORK_PROTOCOLS_STORAGE_KEY = 'apex_network_protocols_policy_v1';

export const OSI_LAYERS: readonly OsiLayerMeta[] = [
  {
    layer: 7,
    name: 'Application',
    pdu: 'Data',
    tcpIpLayer: 'Application',
    role: 'User-facing services, APIs, messaging, DNS, email, and media control',
  },
  {
    layer: 6,
    name: 'Presentation',
    pdu: 'Data',
    tcpIpLayer: 'Application',
    role: 'Data encoding, serialization, compression, and cryptographic formatting',
  },
  {
    layer: 5,
    name: 'Session',
    pdu: 'Data',
    tcpIpLayer: 'Application',
    role: 'Session setup, teardown, RPC dialogs, and signaling coordination',
  },
  {
    layer: 4,
    name: 'Transport',
    pdu: 'Segment / Datagram',
    tcpIpLayer: 'Transport',
    role: 'End-to-end delivery, multiplexing, flow control, and transport encryption',
  },
  {
    layer: 3,
    name: 'Network',
    pdu: 'Packet',
    tcpIpLayer: 'Internet',
    role: 'Logical addressing, routing across autonomous systems, and IP encapsulation',
  },
  {
    layer: 2,
    name: 'Data Link',
    pdu: 'Frame',
    tcpIpLayer: 'Link',
    role: 'Local frame delivery, MAC addressing, VLAN tagging, and link-layer security',
  },
  {
    layer: 1,
    name: 'Physical',
    pdu: 'Bit / Symbol',
    tcpIpLayer: 'Link',
    role: 'Electrical, optical, and RF transmission of raw bits across physical media',
  },
] as const;

export const NETWORK_PROTOCOLS: readonly NetworkProtocol[] = [
  // Layer 7 — Application
  {
    id: 'https',
    acronym: 'HTTPS',
    name: 'Hypertext Transfer Protocol Secure',
    osiLayer: 7,
    tcpIpLayer: 'Application',
    category: 'Web',
    ports: '443',
    transport: 'TCP / TLS 1.3',
    rfc: 'RFC 9110',
    securityStatus: 'encrypted',
    browserNative: true,
    summary: 'Encrypted HTTP request-response communication protecting confidentiality and integrity.',
    hardeningGuidance: 'Require TLS 1.3, enable HSTS preload, and disable legacy cipher suites.',
  },
  {
    id: 'http3',
    acronym: 'HTTP/3',
    name: 'HTTP over QUIC',
    osiLayer: 7,
    tcpIpLayer: 'Application',
    category: 'Web',
    ports: '443',
    transport: 'UDP / QUIC',
    rfc: 'RFC 9114',
    securityStatus: 'encrypted',
    browserNative: true,
    summary: 'Modern multiplexed HTTP transport running over QUIC with always-on TLS 1.3 encryption.',
    hardeningGuidance: 'Enable ALPN negotiation, enforce strict Alt-Svc headers, and validate 0-RTT replay limits.',
  },
  {
    id: 'http2',
    acronym: 'HTTP/2',
    name: 'Hypertext Transfer Protocol Version 2',
    osiLayer: 7,
    tcpIpLayer: 'Application',
    category: 'Web',
    ports: '443',
    transport: 'TCP / TLS',
    rfc: 'RFC 9113',
    securityStatus: 'encrypted',
    browserNative: true,
    summary: 'Binary-framed multiplexed HTTP reducing latency with header compression (HPACK).',
    hardeningGuidance: 'Serve exclusively over TLS and enforce stream/reset rate limits against rapid-reset abuse.',
  },
  {
    id: 'http1',
    acronym: 'HTTP',
    name: 'Hypertext Transfer Protocol (Plaintext)',
    osiLayer: 7,
    tcpIpLayer: 'Application',
    category: 'Web',
    ports: '80',
    transport: 'TCP',
    rfc: 'RFC 9112',
    securityStatus: 'plaintext',
    browserNative: true,
    secureAlternative: 'HTTPS / HTTP/3',
    summary: 'Unencrypted web transport susceptible to interception and modification in transit.',
    hardeningGuidance: 'Redirect all port 80 requests permanently (308/301) to HTTPS.',
  },
  {
    id: 'wss',
    acronym: 'WSS',
    name: 'WebSocket Secure',
    osiLayer: 7,
    tcpIpLayer: 'Application',
    category: 'Real-Time',
    ports: '443',
    transport: 'TCP / TLS',
    rfc: 'RFC 6455',
    securityStatus: 'encrypted',
    browserNative: true,
    summary: 'Full-duplex persistent message channel encrypted with TLS for interactive web apps.',
    hardeningGuidance: 'Validate Origin headers strictly, authenticate handshakes, and enforce message size caps.',
  },
  {
    id: 'ws',
    acronym: 'WS',
    name: 'WebSocket (Plaintext)',
    osiLayer: 7,
    tcpIpLayer: 'Application',
    category: 'Real-Time',
    ports: '80',
    transport: 'TCP',
    rfc: 'RFC 6455',
    securityStatus: 'plaintext',
    browserNative: true,
    secureAlternative: 'WSS',
    summary: 'Unencrypted bidirectional web socket stream vulnerable to eavesdropping.',
    hardeningGuidance: 'Disable ws:// endpoints in production and require wss:// everywhere.',
  },
  {
    id: 'webrtc',
    acronym: 'WebRTC',
    name: 'Web Real-Time Communication',
    osiLayer: 7,
    tcpIpLayer: 'Application',
    category: 'Media',
    ports: 'Dynamic UDP/TCP',
    transport: 'UDP / DTLS / SRTP',
    rfc: 'RFC 8825',
    securityStatus: 'encrypted',
    browserNative: true,
    summary: 'Peer-to-peer browser audio, video, and data channels with mandatory DTLS/SRTP encryption.',
    hardeningGuidance: 'Authenticate signaling servers, configure TURN with short-lived credentials, and honor user permission prompts.',
  },
  {
    id: 'srtp',
    acronym: 'SRTP',
    name: 'Secure Real-Time Transport Protocol',
    osiLayer: 7,
    tcpIpLayer: 'Application',
    category: 'Media',
    ports: 'Dynamic UDP',
    transport: 'UDP',
    rfc: 'RFC 3711',
    securityStatus: 'encrypted',
    browserNative: true,
    summary: 'Provides AES encryption, authentication, and replay protection for RTP media streams.',
    hardeningGuidance: 'Key SRTP via DTLS-SRTP rather than plaintext SDP key exchange.',
  },
  {
    id: 'rtsps',
    acronym: 'RTSPS',
    name: 'Real Time Streaming Protocol Secure',
    osiLayer: 7,
    tcpIpLayer: 'Application',
    category: 'Media',
    ports: '322',
    transport: 'TCP / TLS',
    rfc: 'RFC 7826',
    securityStatus: 'encrypted',
    browserNative: false,
    summary: 'TLS-protected control protocol for authorized live video streaming and playback.',
    hardeningGuidance: 'Pair with SRTP media encryption, strong per-device credentials, and isolated camera VLANs.',
  },
  {
    id: 'rtsp',
    acronym: 'RTSP',
    name: 'Real Time Streaming Protocol (Plaintext)',
    osiLayer: 7,
    tcpIpLayer: 'Application',
    category: 'Media',
    ports: '554',
    transport: 'TCP / UDP',
    rfc: 'RFC 7826',
    securityStatus: 'legacy',
    browserNative: false,
    secureAlternative: 'RTSPS + SRTP',
    summary: 'Unencrypted media session control protocol commonly exposed on older IP cameras.',
    hardeningGuidance: 'Block direct WAN exposure, isolate on a private VLAN, and upgrade to RTSPS with Digest or token auth.',
  },
  {
    id: 'onvif-t',
    acronym: 'ONVIF-T',
    name: 'ONVIF Profile T (Secure Streaming)',
    osiLayer: 7,
    tcpIpLayer: 'Application',
    category: 'Media',
    ports: '443',
    transport: 'TCP / TLS',
    rfc: 'ONVIF Spec',
    securityStatus: 'encrypted',
    browserNative: false,
    summary: 'Standardized IP video interoperability profile supporting HTTPS, TLS, and digest authentication.',
    hardeningGuidance: 'Enable HTTPS-only endpoints, enforce unique service accounts, and rotate device certificates.',
  },
  {
    id: 'dns',
    acronym: 'DNS',
    name: 'Domain Name System',
    osiLayer: 7,
    tcpIpLayer: 'Application',
    category: 'Naming',
    ports: '53',
    transport: 'UDP / TCP',
    rfc: 'RFC 1035',
    securityStatus: 'plaintext',
    browserNative: false,
    secureAlternative: 'DoH / DoT + DNSSEC',
    summary: 'Translates human-readable domain names into IPv4 and IPv6 addresses.',
    hardeningGuidance: 'Validate responses with DNSSEC and migrate stub resolvers to DoT or DoH.',
  },
  {
    id: 'dnssec',
    acronym: 'DNSSEC',
    name: 'DNS Security Extensions',
    osiLayer: 7,
    tcpIpLayer: 'Application',
    category: 'Naming',
    ports: '53',
    transport: 'UDP / TCP',
    rfc: 'RFC 9364',
    securityStatus: 'authenticated',
    browserNative: false,
    summary: 'Adds cryptographic signatures to DNS records to prevent spoofing and cache poisoning.',
    hardeningGuidance: 'Sign authoritative zones using ECDSA (P-256) and monitor automated key rollovers.',
  },
  {
    id: 'doh',
    acronym: 'DoH',
    name: 'DNS over HTTPS',
    osiLayer: 7,
    tcpIpLayer: 'Application',
    category: 'Naming',
    ports: '443',
    transport: 'TCP / TLS',
    rfc: 'RFC 8484',
    securityStatus: 'encrypted',
    browserNative: true,
    summary: 'Encapsulates DNS queries inside HTTPS to protect lookup privacy and integrity.',
    hardeningGuidance: 'Use trusted resolvers with DNSSEC validation and audit egress policy.',
  },
  {
    id: 'dot',
    acronym: 'DoT',
    name: 'DNS over TLS',
    osiLayer: 7,
    tcpIpLayer: 'Application',
    category: 'Naming',
    ports: '853',
    transport: 'TCP / TLS',
    rfc: 'RFC 7858',
    securityStatus: 'encrypted',
    browserNative: false,
    summary: 'Encrypts DNS queries directly inside a dedicated TLS session on port 853.',
    hardeningGuidance: 'Require strict server certificate hostname pinning and fall back safely only by policy.',
  },
  {
    id: 'dhcp',
    acronym: 'DHCP',
    name: 'Dynamic Host Configuration Protocol',
    osiLayer: 7,
    tcpIpLayer: 'Application',
    category: 'Configuration',
    ports: '67 / 68',
    transport: 'UDP',
    rfc: 'RFC 2131',
    securityStatus: 'plaintext',
    browserNative: false,
    secureAlternative: 'DHCP Snooping + 802.1X',
    summary: 'Automatically assigns IPv4 addresses, subnet masks, gateways, and DNS servers.',
    hardeningGuidance: 'Enable DHCP snooping on managed switches to block rogue DHCP servers.',
  },
  {
    id: 'dhcpv6',
    acronym: 'DHCPv6',
    name: 'DHCP for IPv6',
    osiLayer: 7,
    tcpIpLayer: 'Application',
    category: 'Configuration',
    ports: '546 / 547',
    transport: 'UDP',
    rfc: 'RFC 8415',
    securityStatus: 'plaintext',
    browserNative: false,
    secureAlternative: 'RA Guard + DHCPv6 Guard',
    summary: 'Provides stateful IPv6 address and configuration distribution.',
    hardeningGuidance: 'Enable switch-level DHCPv6 Guard and IPv6 RA Guard on access ports.',
  },
  {
    id: 'ntp',
    acronym: 'NTP',
    name: 'Network Time Protocol',
    osiLayer: 7,
    tcpIpLayer: 'Application',
    category: 'Time',
    ports: '123',
    transport: 'UDP',
    rfc: 'RFC 5905',
    securityStatus: 'plaintext',
    browserNative: false,
    secureAlternative: 'NTS (RFC 8915)',
    summary: 'Synchronizes system clocks accurately across distributed network hosts.',
    hardeningGuidance: 'Disable monlist mode and restrict NTP queries to internal stratum servers.',
  },
  {
    id: 'nts',
    acronym: 'NTS',
    name: 'Network Time Security',
    osiLayer: 7,
    tcpIpLayer: 'Application',
    category: 'Time',
    ports: '4460 / 123',
    transport: 'TLS / UDP',
    rfc: 'RFC 8915',
    securityStatus: 'authenticated',
    browserNative: false,
    summary: 'Authenticates NTP time synchronization using TLS key establishment and AEAD cookies.',
    hardeningGuidance: 'Use NTS-capable time sources for audit logs and TLS certificate checks.',
  },
  {
    id: 'ssh',
    acronym: 'SSH',
    name: 'Secure Shell',
    osiLayer: 7,
    tcpIpLayer: 'Application',
    category: 'Remote Access',
    ports: '22',
    transport: 'TCP',
    rfc: 'RFC 4251',
    securityStatus: 'encrypted',
    browserNative: false,
    summary: 'Encrypted remote command-line administration, tunneling, and public-key authentication.',
    hardeningGuidance: 'Require Ed25519 keys or short-lived SSH certs, disable root password login, and restrict source IPs.',
  },
  {
    id: 'sftp',
    acronym: 'SFTP',
    name: 'SSH File Transfer Protocol',
    osiLayer: 7,
    tcpIpLayer: 'Application',
    category: 'File Transfer',
    ports: '22',
    transport: 'TCP / SSH',
    rfc: 'draft-ietf-secsh',
    securityStatus: 'encrypted',
    browserNative: false,
    summary: 'Encrypted interactive file transfer layered over an authenticated SSH channel.',
    hardeningGuidance: 'Chroot service accounts and restrict ciphers to AEAD suites.',
  },
  {
    id: 'ftps',
    acronym: 'FTPS',
    name: 'FTP over TLS',
    osiLayer: 7,
    tcpIpLayer: 'Application',
    category: 'File Transfer',
    ports: '990 / 21',
    transport: 'TCP / TLS',
    rfc: 'RFC 4217',
    securityStatus: 'encrypted',
    browserNative: false,
    summary: 'Adds TLS encryption for both control and data connections on top of FTP.',
    hardeningGuidance: 'Enforce explicit TLS on both control and data channels; prefer SFTP when feasible.',
  },
  {
    id: 'ftp',
    acronym: 'FTP',
    name: 'File Transfer Protocol (Legacy)',
    osiLayer: 7,
    tcpIpLayer: 'Application',
    category: 'File Transfer',
    ports: '20 / 21',
    transport: 'TCP',
    rfc: 'RFC 959',
    securityStatus: 'legacy',
    browserNative: false,
    secureAlternative: 'SFTP / FTPS',
    summary: 'Legacy file transfer protocol transmitting credentials and files in clear text.',
    hardeningGuidance: 'Decommission plaintext FTP and migrate all transfers to SFTP or HTTPS.',
  },
  {
    id: 'telnet',
    acronym: 'Telnet',
    name: 'Teletype Network (Legacy)',
    osiLayer: 7,
    tcpIpLayer: 'Application',
    category: 'Remote Access',
    ports: '23',
    transport: 'TCP',
    rfc: 'RFC 854',
    securityStatus: 'legacy',
    browserNative: false,
    secureAlternative: 'SSH',
    summary: 'Unencrypted virtual terminal protocol exposing passwords and keystrokes in plaintext.',
    hardeningGuidance: 'Block TCP/23 across all network boundaries and replace with SSH.',
  },
  {
    id: 'smtp',
    acronym: 'SMTP',
    name: 'Simple Mail Transfer Protocol',
    osiLayer: 7,
    tcpIpLayer: 'Application',
    category: 'Email',
    ports: '25 / 587',
    transport: 'TCP',
    rfc: 'RFC 5321',
    securityStatus: 'plaintext',
    browserNative: false,
    secureAlternative: 'SMTPS + STARTTLS / SPF / DKIM / DMARC',
    summary: 'Relays outbound and inter-server electronic mail.',
    hardeningGuidance: 'Enforce TLS (MTA-STS), SPF, DKIM, and DMARC with reject policy.',
  },
  {
    id: 'smtps',
    acronym: 'SMTPS',
    name: 'SMTP Submission over TLS',
    osiLayer: 7,
    tcpIpLayer: 'Application',
    category: 'Email',
    ports: '465',
    transport: 'TCP / TLS',
    rfc: 'RFC 8314',
    securityStatus: 'encrypted',
    browserNative: false,
    summary: 'Implicit-TLS authenticated mail submission from clients to mail relays.',
    hardeningGuidance: 'Require modern TLS 1.2+/1.3 and OAuth 2.0 or app-specific tokens.',
  },
  {
    id: 'imaps',
    acronym: 'IMAPS',
    name: 'Internet Message Access Protocol Secure',
    osiLayer: 7,
    tcpIpLayer: 'Application',
    category: 'Email',
    ports: '993',
    transport: 'TCP / TLS',
    rfc: 'RFC 9051',
    securityStatus: 'encrypted',
    browserNative: false,
    summary: 'Synchronizes server-stored mailboxes securely over implicit TLS.',
    hardeningGuidance: 'Disable plaintext IMAP (143) and require MFA/OAuth2.',
  },
  {
    id: 'pop3s',
    acronym: 'POP3S',
    name: 'Post Office Protocol v3 Secure',
    osiLayer: 7,
    tcpIpLayer: 'Application',
    category: 'Email',
    ports: '995',
    transport: 'TCP / TLS',
    rfc: 'RFC 8314',
    securityStatus: 'encrypted',
    browserNative: false,
    summary: 'Downloads email messages over an encrypted TLS session.',
    hardeningGuidance: 'Disable plaintext POP3 (110) and prefer IMAPS for multi-device access.',
  },
  {
    id: 'snmpv3',
    acronym: 'SNMPv3',
    name: 'Simple Network Management Protocol v3',
    osiLayer: 7,
    tcpIpLayer: 'Application',
    category: 'Management',
    ports: '161 / 162',
    transport: 'UDP / TCP',
    rfc: 'RFC 3411',
    securityStatus: 'encrypted',
    browserNative: false,
    summary: 'Monitors and manages network infrastructure with user-based auth and AES encryption.',
    hardeningGuidance: 'Use authPriv with SHA-256 and AES-128/256; limit polling to management subnets.',
  },
  {
    id: 'snmpv1',
    acronym: 'SNMPv1/2c',
    name: 'SNMP Legacy Community Strings',
    osiLayer: 7,
    tcpIpLayer: 'Application',
    category: 'Management',
    ports: '161',
    transport: 'UDP',
    rfc: 'RFC 1157',
    securityStatus: 'legacy',
    browserNative: false,
    secureAlternative: 'SNMPv3 (authPriv)',
    summary: 'Legacy telemetry protocol authenticating via cleartext community strings.',
    hardeningGuidance: 'Disable v1/v2c read-write strings and migrate monitoring exclusively to SNMPv3.',
  },
  {
    id: 'ldaps',
    acronym: 'LDAPS',
    name: 'Lightweight Directory Access Protocol Secure',
    osiLayer: 7,
    tcpIpLayer: 'Application',
    category: 'Identity',
    ports: '636',
    transport: 'TCP / TLS',
    rfc: 'RFC 4511',
    securityStatus: 'encrypted',
    browserNative: false,
    summary: 'Directory query and identity lookup protocol wrapped in TLS encryption.',
    hardeningGuidance: 'Enforce TLS channel binding and disable unauthenticated anonymous binds.',
  },
  {
    id: 'kerberos',
    acronym: 'Kerberos',
    name: 'Kerberos Network Authentication',
    osiLayer: 7,
    tcpIpLayer: 'Application',
    category: 'Identity',
    ports: '88',
    transport: 'TCP / UDP',
    rfc: 'RFC 4120',
    securityStatus: 'authenticated',
    browserNative: false,
    summary: 'Ticket-based mutual authentication protocol avoiding plaintext password transmission.',
    hardeningGuidance: 'Disable RC4/DES encryption types, enforce AES-256, and keep NTP tightly synchronized.',
  },
  {
    id: 'oauth2',
    acronym: 'OAuth 2.0',
    name: 'OAuth 2.0 & OpenID Connect',
    osiLayer: 7,
    tcpIpLayer: 'Application',
    category: 'Identity',
    ports: '443',
    transport: 'HTTPS / TLS',
    rfc: 'RFC 6749',
    securityStatus: 'authenticated',
    browserNative: true,
    summary: 'Delegated authorization and federated user authentication framework using scoped tokens.',
    hardeningGuidance: 'Always use Authorization Code flow with PKCE, validate state/nonce, and use short-lived tokens.',
  },
  {
    id: 'mqtts',
    acronym: 'MQTTS',
    name: 'MQTT over TLS',
    osiLayer: 7,
    tcpIpLayer: 'Application',
    category: 'IoT',
    ports: '8883',
    transport: 'TCP / TLS',
    rfc: 'ISO 20922',
    securityStatus: 'encrypted',
    browserNative: true,
    summary: 'Lightweight publish-subscribe messaging protocol secured by TLS for IoT telemetry.',
    hardeningGuidance: 'Require mutual TLS (mTLS) client certificates and per-topic ACL enforcement.',
  },
  {
    id: 'mqtt',
    acronym: 'MQTT',
    name: 'MQTT (Plaintext)',
    osiLayer: 7,
    tcpIpLayer: 'Application',
    category: 'IoT',
    ports: '1883',
    transport: 'TCP',
    rfc: 'ISO 20922',
    securityStatus: 'plaintext',
    browserNative: false,
    secureAlternative: 'MQTTS (TLS 8883)',
    summary: 'Unencrypted publish-subscribe IoT broker protocol.',
    hardeningGuidance: 'Disable port 1883 outside isolated lab environments; enforce MQTTS.',
  },
  {
    id: 'coap',
    acronym: 'CoAP',
    name: 'Constrained Application Protocol',
    osiLayer: 7,
    tcpIpLayer: 'Application',
    category: 'IoT',
    ports: '5683 / 5684',
    transport: 'UDP / DTLS',
    rfc: 'RFC 7252',
    securityStatus: 'encrypted',
    browserNative: false,
    summary: 'RESTful UDP protocol for resource-constrained devices protected by DTLS on port 5684.',
    hardeningGuidance: 'Mandate CoAPS (DTLS) and disallow unauthenticated multicast writes.',
  },
  {
    id: 'amqp',
    acronym: 'AMQPS',
    name: 'Advanced Message Queuing Protocol Secure',
    osiLayer: 7,
    tcpIpLayer: 'Application',
    category: 'Messaging',
    ports: '5671',
    transport: 'TCP / TLS',
    rfc: 'ISO 19464',
    securityStatus: 'encrypted',
    browserNative: false,
    summary: 'Enterprise message-broker protocol with routing guarantees protected by TLS.',
    hardeningGuidance: 'Close plaintext port 5672 and enforce per-queue authorization policies.',
  },
  {
    id: 'smb3',
    acronym: 'SMB3',
    name: 'Server Message Block v3.1.1',
    osiLayer: 7,
    tcpIpLayer: 'Application',
    category: 'Storage',
    ports: '445',
    transport: 'TCP',
    rfc: 'MS-SMB2',
    securityStatus: 'encrypted',
    browserNative: false,
    summary: 'Network file sharing with AES-128/256-GCM encryption and mandatory message signing.',
    hardeningGuidance: 'Disable SMBv1 completely, block TCP/445 at WAN edges, and require SMB signing & encryption.',
  },
  {
    id: 'nfsv4',
    acronym: 'NFSv4.2',
    name: 'Network File System v4',
    osiLayer: 7,
    tcpIpLayer: 'Application',
    category: 'Storage',
    ports: '2049',
    transport: 'TCP',
    rfc: 'RFC 7530',
    securityStatus: 'authenticated',
    browserNative: false,
    summary: 'Distributed Unix/Linux file system with stateful sessions and Kerberos/TLS support.',
    hardeningGuidance: 'Mount with sec=krb5p or RPC-with-TLS and enforce strict subnet exports.',
  },
  {
    id: 'syslog-tls',
    acronym: 'Syslog-TLS',
    name: 'Syslog over TLS',
    osiLayer: 7,
    tcpIpLayer: 'Application',
    category: 'Observability',
    ports: '6514',
    transport: 'TCP / TLS',
    rfc: 'RFC 5425',
    securityStatus: 'encrypted',
    browserNative: false,
    summary: 'Centralized security event and audit log shipping protected in transit by TLS.',
    hardeningGuidance: 'Enable mutual TLS between log forwarders and SIEM collectors to prevent log spoofing.',
  },
  {
    id: 'radius',
    acronym: 'RADIUS',
    name: 'Remote Authentication Dial-In User Service',
    osiLayer: 7,
    tcpIpLayer: 'Application',
    category: 'AAA',
    ports: '1812 / 1813',
    transport: 'UDP / TLS (RadSec)',
    rfc: 'RFC 2865',
    securityStatus: 'authenticated',
    browserNative: false,
    summary: 'Centralized authentication, authorization, and accounting for Wi-Fi and VPN access.',
    hardeningGuidance: 'Migrate legacy UDP RADIUS to RadSec (TLS over TCP/2083) to mitigate prefix attacks.',
  },

  // Layer 6 — Presentation
  {
    id: 'x509',
    acronym: 'X.509',
    name: 'Public Key Infrastructure Certificates',
    osiLayer: 6,
    tcpIpLayer: 'Application',
    category: 'Cryptography',
    ports: 'N/A',
    transport: 'ASN.1 / DER / PEM',
    rfc: 'RFC 5280',
    securityStatus: 'authenticated',
    browserNative: true,
    summary: 'Standard certificate format binding verified identities to public cryptographic keys.',
    hardeningGuidance: 'Use short-lived ECDSA/Ed25519 certificates, automate renewal, and enable OCSP stapling.',
  },
  {
    id: 'protobuf',
    acronym: 'Protobuf',
    name: 'Protocol Buffers',
    osiLayer: 6,
    tcpIpLayer: 'Application',
    category: 'Serialization',
    ports: 'N/A',
    transport: 'Binary Schema',
    rfc: 'Protobuf Spec',
    securityStatus: 'authenticated',
    browserNative: true,
    summary: 'Compact, strongly-typed binary serialization format used in high-throughput APIs.',
    hardeningGuidance: 'Enforce strict maximum field lengths and message sizes before deserializing untrusted input.',
  },
  {
    id: 'cbor',
    acronym: 'CBOR',
    name: 'Concise Binary Object Representation',
    osiLayer: 6,
    tcpIpLayer: 'Application',
    category: 'Serialization',
    ports: 'N/A',
    transport: 'Binary',
    rfc: 'RFC 8949',
    securityStatus: 'authenticated',
    browserNative: true,
    summary: 'Compact JSON-like binary format used in WebAuthn, COSE, and IoT protocols.',
    hardeningGuidance: 'Validate deterministic encoding and reject duplicate keys in security-sensitive tokens.',
  },
  {
    id: 'mime',
    acronym: 'MIME',
    name: 'Multipurpose Internet Mail Extensions',
    osiLayer: 6,
    tcpIpLayer: 'Application',
    category: 'Encoding',
    ports: 'N/A',
    transport: 'Text / Binary',
    rfc: 'RFC 2045',
    securityStatus: 'plaintext',
    browserNative: true,
    secureAlternative: 'S/MIME + strict Content-Type',
    summary: 'Describes media types, character sets, and multipart payloads for HTTP and email.',
    hardeningGuidance: 'Send X-Content-Type-Options: nosniff and validate upload magic bytes server-side.',
  },
  {
    id: 'asn1',
    acronym: 'ASN.1',
    name: 'Abstract Syntax Notation One',
    osiLayer: 6,
    tcpIpLayer: 'Application',
    category: 'Encoding',
    ports: 'N/A',
    transport: 'DER / BER / PER',
    rfc: 'ITU-T X.680',
    securityStatus: 'plaintext',
    browserNative: false,
    secureAlternative: 'Strict DER validation',
    summary: 'Formal data schema language underlying TLS certificates, SNMP, and LDAP.',
    hardeningGuidance: 'Use memory-safe parsers and enforce canonical DER decoding rules.',
  },
  {
    id: 'brotli',
    acronym: 'Brotli',
    name: 'Brotli / gzip Compression',
    osiLayer: 6,
    tcpIpLayer: 'Application',
    category: 'Compression',
    ports: 'N/A',
    transport: 'Stream Encoding',
    rfc: 'RFC 7932',
    securityStatus: 'plaintext',
    browserNative: true,
    secureAlternative: 'Disable compression on secret-bearing reflections',
    summary: 'Reduces payload transfer size for web assets and text responses.',
    hardeningGuidance: 'Avoid reflecting user secrets alongside attacker-controlled text in compressed HTTPS bodies.',
  },
  {
    id: 'utf8',
    acronym: 'UTF-8',
    name: 'Unicode Transformation Format 8-bit',
    osiLayer: 6,
    tcpIpLayer: 'Application',
    category: 'Encoding',
    ports: 'N/A',
    transport: 'Character Encoding',
    rfc: 'RFC 3629',
    securityStatus: 'plaintext',
    browserNative: true,
    secureAlternative: 'Strict UTF-8 normalization',
    summary: 'Universal variable-width character encoding powering modern web and API payloads.',
    hardeningGuidance: 'Reject overlong/invalid byte sequences and normalize identifiers consistently (NFC).',
  },

  // Layer 5 — Session
  {
    id: 'grpc',
    acronym: 'gRPC',
    name: 'Google Remote Procedure Call',
    osiLayer: 5,
    tcpIpLayer: 'Application',
    category: 'RPC',
    ports: '443 / 50051',
    transport: 'HTTP/2 / TLS',
    rfc: 'gRPC Spec',
    securityStatus: 'encrypted',
    browserNative: true,
    summary: 'Streaming RPC framework built on HTTP/2 and Protocol Buffers (gRPC-Web in browsers).',
    hardeningGuidance: 'Mandate mTLS for service-to-service traffic and disable server reflection in production.',
  },
  {
    id: 'sip',
    acronym: 'SIPS / SIP',
    name: 'Session Initiation Protocol',
    osiLayer: 5,
    tcpIpLayer: 'Application',
    category: 'Signaling',
    ports: '5061 (TLS) / 5060',
    transport: 'TLS / TCP / UDP',
    rfc: 'RFC 3261',
    securityStatus: 'encrypted',
    browserNative: true,
    summary: 'Establishes, modifies, and terminates voice/video sessions (SIPS over TLS, SIP-over-WSS).',
    hardeningGuidance: 'Disable unencrypted port 5060, enforce SIPS on 5061, and rate-limit INVITE/REGISTER.',
  },
  {
    id: 'sdp',
    acronym: 'SDP',
    name: 'Session Description Protocol',
    osiLayer: 5,
    tcpIpLayer: 'Application',
    category: 'Signaling',
    ports: 'N/A',
    transport: 'Carried in SIP/WebRTC',
    rfc: 'RFC 8866',
    securityStatus: 'authenticated',
    browserNative: true,
    summary: 'Negotiates codecs, network candidates, and DTLS fingerprints for multimedia sessions.',
    hardeningGuidance: 'Carry SDP exclusively over authenticated HTTPS/WSS or SIPS signaling channels.',
  },
  {
    id: 'socks5',
    acronym: 'SOCKS5',
    name: 'Socket Secure Proxy v5',
    osiLayer: 5,
    tcpIpLayer: 'Application',
    category: 'Proxy',
    ports: '1080',
    transport: 'TCP / UDP',
    rfc: 'RFC 1928',
    securityStatus: 'authenticated',
    browserNative: false,
    summary: 'Session-layer proxy routing TCP/UDP connections with optional authentication.',
    hardeningGuidance: 'Bind SOCKS5 only to authenticated private tunnels (SSH/WireGuard); never expose openly.',
  },
  {
    id: 'netbios',
    acronym: 'NetBIOS',
    name: 'Network Basic Input/Output System',
    osiLayer: 5,
    tcpIpLayer: 'Application',
    category: 'Legacy Session',
    ports: '137 / 138 / 139',
    transport: 'UDP / TCP',
    rfc: 'RFC 1001',
    securityStatus: 'legacy',
    browserNative: false,
    secureAlternative: 'DNS + SMB3 over 445',
    summary: 'Legacy LAN name resolution and session service prone to broadcast spoofing.',
    hardeningGuidance: 'Disable NetBIOS over TCP/IP across modern endpoints and rely on DNS.',
  },
  {
    id: 'pptp',
    acronym: 'PPTP',
    name: 'Point-to-Point Tunneling Protocol',
    osiLayer: 5,
    tcpIpLayer: 'Application',
    category: 'Legacy VPN',
    ports: '1723',
    transport: 'TCP / GRE',
    rfc: 'RFC 2637',
    securityStatus: 'legacy',
    browserNative: false,
    secureAlternative: 'WireGuard / IKEv2 IPsec',
    summary: 'Deprecated VPN session protocol with broken MS-CHAPv2 cryptography.',
    hardeningGuidance: 'Decommission immediately and migrate remote access to WireGuard or IKEv2/IPsec.',
  },

  // Layer 4 — Transport
  {
    id: 'tls13',
    acronym: 'TLS 1.3',
    name: 'Transport Layer Security 1.3',
    osiLayer: 4,
    tcpIpLayer: 'Transport',
    category: 'Encryption',
    ports: '443 (typical)',
    transport: 'TCP',
    rfc: 'RFC 8446',
    securityStatus: 'encrypted',
    browserNative: true,
    summary: 'Provides forward-secret, low-latency encryption and mutual or server authentication.',
    hardeningGuidance: 'Disable TLS 1.0/1.1, enforce AEAD ciphers (AES-GCM, ChaCha20-Poly1305), and monitor cert expiry.',
  },
  {
    id: 'dtls13',
    acronym: 'DTLS 1.3',
    name: 'Datagram Transport Layer Security 1.3',
    osiLayer: 4,
    tcpIpLayer: 'Transport',
    category: 'Encryption',
    ports: 'Dynamic UDP',
    transport: 'UDP',
    rfc: 'RFC 9147',
    securityStatus: 'encrypted',
    browserNative: true,
    summary: 'Secures latency-sensitive UDP datagrams for WebRTC, CoAP, and VPN tunnels.',
    hardeningGuidance: 'Disable DTLS 1.0 and enforce strict anti-replay window protection.',
  },
  {
    id: 'quic',
    acronym: 'QUIC',
    name: 'QUIC Multiplexed Transport',
    osiLayer: 4,
    tcpIpLayer: 'Transport',
    category: 'Transport',
    ports: '443',
    transport: 'UDP',
    rfc: 'RFC 9000',
    securityStatus: 'encrypted',
    browserNative: true,
    summary: 'Connection-oriented, encrypted UDP transport powering HTTP/3 with connection migration.',
    hardeningGuidance: 'Enable Retry tokens against address spoofing and cap concurrent streams per client.',
  },
  {
    id: 'tcp',
    acronym: 'TCP',
    name: 'Transmission Control Protocol',
    osiLayer: 4,
    tcpIpLayer: 'Transport',
    category: 'Transport',
    ports: '0–65535',
    transport: 'IP',
    rfc: 'RFC 9293',
    securityStatus: 'plaintext',
    browserNative: true,
    secureAlternative: 'TCP + TLS 1.3',
    summary: 'Reliable, ordered, congestion-controlled byte-stream delivery across IP networks.',
    hardeningGuidance: 'Enable SYN cookies, tune keepalives, and layer TLS 1.3 for confidentiality.',
  },
  {
    id: 'udp',
    acronym: 'UDP',
    name: 'User Datagram Protocol',
    osiLayer: 4,
    tcpIpLayer: 'Transport',
    category: 'Transport',
    ports: '0–65535',
    transport: 'IP',
    rfc: 'RFC 768',
    securityStatus: 'plaintext',
    browserNative: true,
    secureAlternative: 'UDP + DTLS / QUIC / WireGuard',
    summary: 'Low-overhead connectionless datagram transport ideal for DNS, media, and QUIC.',
    hardeningGuidance: 'Filter amplification-prone services and protect payloads with DTLS or QUIC.',
  },
  {
    id: 'sctp',
    acronym: 'SCTP',
    name: 'Stream Control Transmission Protocol',
    osiLayer: 4,
    tcpIpLayer: 'Transport',
    category: 'Transport',
    ports: 'Dynamic',
    transport: 'IP / DTLS (WebRTC)',
    rfc: 'RFC 9260',
    securityStatus: 'authenticated',
    browserNative: true,
    summary: 'Multi-homed message-oriented transport powering WebRTC DataChannels and telecom signaling.',
    hardeningGuidance: 'Always run SCTP over DTLS in WebRTC and IPsec in carrier cores.',
  },

  // Layer 3 — Network
  {
    id: 'ipv4',
    acronym: 'IPv4',
    name: 'Internet Protocol Version 4',
    osiLayer: 3,
    tcpIpLayer: 'Internet',
    category: 'Addressing',
    ports: 'N/A',
    transport: 'L3 Packet',
    rfc: 'RFC 791',
    securityStatus: 'plaintext',
    browserNative: false,
    secureAlternative: 'IPv4 + IPsec / WireGuard',
    summary: '32-bit logical packet addressing and best-effort routing across internetworks.',
    hardeningGuidance: 'Apply BCP 38 ingress filtering to block spoofed source IPv4 addresses.',
  },
  {
    id: 'ipv6',
    acronym: 'IPv6',
    name: 'Internet Protocol Version 6',
    osiLayer: 3,
    tcpIpLayer: 'Internet',
    category: 'Addressing',
    ports: 'N/A',
    transport: 'L3 Packet',
    rfc: 'RFC 8200',
    securityStatus: 'plaintext',
    browserNative: false,
    secureAlternative: 'IPv6 + IPsec + RA Guard',
    summary: '128-bit successor to IPv4 providing expanded address space and simplified headers.',
    hardeningGuidance: 'Enforce matching IPv6 firewall policies, RA Guard, and privacy temporary addresses.',
  },
  {
    id: 'ipsec',
    acronym: 'IPsec',
    name: 'Internet Protocol Security (ESP/IKEv2)',
    osiLayer: 3,
    tcpIpLayer: 'Internet',
    category: 'Encryption',
    ports: '500 / 4500',
    transport: 'ESP (50) / UDP',
    rfc: 'RFC 4301',
    securityStatus: 'encrypted',
    browserNative: false,
    summary: 'Network-layer cryptographic suite authenticating and encrypting IP packets end-to-end.',
    hardeningGuidance: 'Use IKEv2 with AES-GCM-256 and certificate authentication; retire IKEv1 aggressive mode.',
  },
  {
    id: 'icmp',
    acronym: 'ICMP',
    name: 'Internet Control Message Protocol',
    osiLayer: 3,
    tcpIpLayer: 'Internet',
    category: 'Diagnostics',
    ports: 'N/A',
    transport: 'IP Proto 1',
    rfc: 'RFC 792',
    securityStatus: 'plaintext',
    browserNative: false,
    secureAlternative: 'Rate-limited ICMP filtering',
    summary: 'Reports routing errors, unreachable hosts, and echo diagnostics (ping/traceroute).',
    hardeningGuidance: 'Rate-limit echo traffic and block ICMP redirects to prevent route hijacking.',
  },
  {
    id: 'icmpv6',
    acronym: 'ICMPv6',
    name: 'ICMP for IPv6',
    osiLayer: 3,
    tcpIpLayer: 'Internet',
    category: 'Diagnostics',
    ports: 'N/A',
    transport: 'IPv6 Next Header 58',
    rfc: 'RFC 4443',
    securityStatus: 'plaintext',
    browserNative: false,
    secureAlternative: 'RFC 4890 selective filtering',
    summary: 'Essential IPv6 neighbor discovery, MTU discovery, and error signaling.',
    hardeningGuidance: 'Never blindly drop all ICMPv6; follow RFC 4890 filtering and enable RA Guard.',
  },
  {
    id: 'ospf',
    acronym: 'OSPF',
    name: 'Open Shortest Path First',
    osiLayer: 3,
    tcpIpLayer: 'Internet',
    category: 'Routing',
    ports: 'N/A',
    transport: 'IP Proto 89',
    rfc: 'RFC 2328',
    securityStatus: 'authenticated',
    browserNative: false,
    summary: 'Link-state interior gateway protocol calculating loop-free shortest paths.',
    hardeningGuidance: 'Enable HMAC-SHA-256 authentication on all adjacencies and mark non-router ports passive.',
  },
  {
    id: 'bgp',
    acronym: 'BGP',
    name: 'Border Gateway Protocol',
    osiLayer: 3,
    tcpIpLayer: 'Internet',
    category: 'Routing',
    ports: '179',
    transport: 'TCP',
    rfc: 'RFC 4271',
    securityStatus: 'authenticated',
    browserNative: false,
    summary: 'Inter-domain path-vector protocol routing prefixes between autonomous systems.',
    hardeningGuidance: 'Deploy RPKI route origin validation (ROV), max-prefix limits, and TCP-AO authentication.',
  },
  {
    id: 'vxlan',
    acronym: 'VXLAN',
    name: 'Virtual Extensible LAN',
    osiLayer: 3,
    tcpIpLayer: 'Internet',
    category: 'Overlay',
    ports: '4789',
    transport: 'UDP',
    rfc: 'RFC 7348',
    securityStatus: 'plaintext',
    browserNative: false,
    secureAlternative: 'VXLAN over IPsec / GENEVE',
    summary: 'Encapsulates Layer 2 Ethernet frames inside Layer 3 UDP packets for cloud overlays.',
    hardeningGuidance: 'Encrypt overlay underlay links with IPsec or MACsec and authenticate control planes (EVPN).',
  },

  // Layer 2 — Data Link
  {
    id: 'ethernet',
    acronym: 'Ethernet',
    name: 'IEEE 802.3 Ethernet MAC',
    osiLayer: 2,
    tcpIpLayer: 'Link',
    category: 'LAN',
    ports: 'N/A',
    transport: 'L2 Frame',
    rfc: 'IEEE 802.3',
    securityStatus: 'plaintext',
    browserNative: false,
    secureAlternative: '802.1X + MACsec',
    summary: 'Core wired LAN framing, CRC error checking, and hardware MAC addressing.',
    hardeningGuidance: 'Enable port security, 802.1X NAC, and disable unused physical switch ports.',
  },
  {
    id: 'macsec',
    acronym: 'MACsec',
    name: 'Media Access Control Security',
    osiLayer: 2,
    tcpIpLayer: 'Link',
    category: 'Encryption',
    ports: 'N/A',
    transport: 'EtherType 0x88E5',
    rfc: 'IEEE 802.1AE',
    securityStatus: 'encrypted',
    browserNative: false,
    summary: 'Line-rate hop-by-hop Layer 2 frame encryption and integrity verification.',
    hardeningGuidance: 'Deploy GCM-AES-256 cipher suite with MKA key agreement across backbone links.',
  },
  {
    id: 'wpa3',
    acronym: 'WPA3',
    name: 'Wi-Fi Protected Access 3 (SAE)',
    osiLayer: 2,
    tcpIpLayer: 'Link',
    category: 'Wireless',
    ports: 'N/A',
    transport: 'IEEE 802.11',
    rfc: 'Wi-Fi Alliance',
    securityStatus: 'encrypted',
    browserNative: false,
    summary: 'Modern wireless authentication protecting against offline dictionary attacks with PMF.',
    hardeningGuidance: 'Require Protected Management Frames (802.11w) and Enterprise 192-bit mode where supported.',
  },
  {
    id: 'vlan',
    acronym: '802.1Q',
    name: 'IEEE 802.1Q VLAN Tagging',
    osiLayer: 2,
    tcpIpLayer: 'Link',
    category: 'Segmentation',
    ports: 'N/A',
    transport: 'EtherType 0x8100',
    rfc: 'IEEE 802.1Q',
    securityStatus: 'authenticated',
    browserNative: false,
    summary: 'Logically segments broadcast domains (e.g., separating cameras, IoT, and corporate hosts).',
    hardeningGuidance: 'Change default native VLAN, disable DTP auto-trunking, and enforce inter-VLAN ACLs.',
  },
  {
    id: 'arp',
    acronym: 'ARP',
    name: 'Address Resolution Protocol',
    osiLayer: 2,
    tcpIpLayer: 'Link',
    category: 'Resolution',
    ports: 'N/A',
    transport: 'EtherType 0x0806',
    rfc: 'RFC 826',
    securityStatus: 'plaintext',
    browserNative: false,
    secureAlternative: 'Dynamic ARP Inspection (DAI)',
    summary: 'Maps local IPv4 addresses to hardware MAC addresses inside a broadcast domain.',
    hardeningGuidance: 'Enable Dynamic ARP Inspection (DAI) tied to DHCP snooping tables on switches.',
  },
  {
    id: 'ndp',
    acronym: 'NDP',
    name: 'Neighbor Discovery Protocol (IPv6)',
    osiLayer: 2,
    tcpIpLayer: 'Link',
    category: 'Resolution',
    ports: 'N/A',
    transport: 'ICMPv6',
    rfc: 'RFC 4861',
    securityStatus: 'plaintext',
    browserNative: false,
    secureAlternative: 'RA Guard + Neighbor Inspection',
    summary: 'Replaces ARP in IPv6 for link resolution, router discovery, and duplicate detection.',
    hardeningGuidance: 'Enable switch RA Guard and ND inspection on untrusted access VLANs.',
  },
  {
    id: 'stp',
    acronym: 'RSTP',
    name: 'Rapid Spanning Tree Protocol',
    osiLayer: 2,
    tcpIpLayer: 'Link',
    category: 'Resilience',
    ports: 'N/A',
    transport: 'L2 BPDU',
    rfc: 'IEEE 802.1w',
    securityStatus: 'plaintext',
    browserNative: false,
    secureAlternative: 'BPDU Guard + Root Guard',
    summary: 'Prevents Layer 2 switching loops while supporting fast redundant link failover.',
    hardeningGuidance: 'Configure BPDU Guard on all edge ports and Root Guard on distribution boundaries.',
  },

  // Layer 1 — Physical
  {
    id: 'phy-8023',
    acronym: '10GBASE-T',
    name: 'Ethernet Physical Layer (Copper & Fiber)',
    osiLayer: 1,
    tcpIpLayer: 'Link',
    category: 'Wired Media',
    ports: 'N/A',
    transport: 'Twisted Pair / Fiber',
    rfc: 'IEEE 802.3',
    securityStatus: 'plaintext',
    browserNative: false,
    secureAlternative: 'Physical conduit + MACsec',
    summary: 'Transmits encoded Ethernet symbols over copper cabling or optical fiber transceivers.',
    hardeningGuidance: 'Secure wiring closets physically and protect long-haul fiber links with MACsec.',
  },
  {
    id: 'phy-wifi',
    acronym: '802.11ax/be',
    name: 'Wi-Fi 6 / 7 OFDM Radio PHY',
    osiLayer: 1,
    tcpIpLayer: 'Link',
    category: 'RF Media',
    ports: 'N/A',
    transport: '2.4 / 5 / 6 GHz RF',
    rfc: 'IEEE 802.11ax',
    securityStatus: 'plaintext',
    browserNative: false,
    secureAlternative: 'WPA3 + RF Containment',
    summary: 'High-efficiency wireless radio modulation and beamforming across unlicensed spectrum.',
    hardeningGuidance: 'Tune transmit power to match facility boundaries and monitor rogue access points.',
  },
  {
    id: 'phy-ble',
    acronym: 'BLE PHY',
    name: 'Bluetooth Low Energy Physical Layer',
    osiLayer: 1,
    tcpIpLayer: 'Link',
    category: 'RF Media',
    ports: 'N/A',
    transport: '2.4 GHz GFSK',
    rfc: 'Bluetooth Core 5.4',
    securityStatus: 'plaintext',
    browserNative: false,
    secureAlternative: 'LE Secure Connections (ECDH)',
    summary: 'Short-range low-power radio carrier supporting sensor beacons and wearable accessories.',
    hardeningGuidance: 'Require LE Secure Connections pairing and disable legacy Just Works mode for sensitive devices.',
  },
  {
    id: 'phy-sonet',
    acronym: 'SONET/OTN',
    name: 'Optical Transport Network',
    osiLayer: 1,
    tcpIpLayer: 'Link',
    category: 'Backbone',
    ports: 'N/A',
    transport: 'Optical Wavelength',
    rfc: 'ITU-T G.709',
    securityStatus: 'plaintext',
    browserNative: false,
    secureAlternative: 'Layer 1 Optical Encryption (AES-256)',
    summary: 'Long-haul synchronous optical carrier framing powering telecom and data-center backbones.',
    hardeningGuidance: 'Apply L1 transponder encryption on dark-fiber links traversing third-party facilities.',
  },
];

export const POLICY_PRESETS: Record<PolicyPresetId, { label: string; description: string }> = {
  hardened: {
    label: 'Standard Hardened',
    description: 'Enforces encrypted/authenticated protocols, audits plaintext, and blocks legacy insecure standards.',
  },
  'zero-trust': {
    label: 'Zero-Trust Strict',
    description: 'Enforces encrypted protocols only and blocks all plaintext and legacy protocols pending upgrade.',
  },
  'browser-native': {
    label: 'Browser-Native Only',
    description: 'Enforces web-runtime protocols (HTTPS, HTTP/3, WSS, WebRTC, DoH, OAuth 2.0) and audits OS-level specs.',
  },
  reference: {
    label: 'Full OSI Reference',
    description: 'Audits all 7 OSI layers in non-blocking reference mode for architecture review and education.',
  },
};

export function createPolicyForPreset(preset: PolicyPresetId): Record<string, ProtocolPolicyAction> {
  const map: Record<string, ProtocolPolicyAction> = {};
  for (const proto of NETWORK_PROTOCOLS) {
    if (preset === 'hardened') {
      if (proto.securityStatus === 'encrypted' || proto.securityStatus === 'authenticated') {
        map[proto.id] = 'enforce';
      } else if (proto.securityStatus === 'legacy') {
        map[proto.id] = 'block';
      } else {
        map[proto.id] = 'audit';
      }
    } else if (preset === 'zero-trust') {
      if (proto.securityStatus === 'encrypted') {
        map[proto.id] = 'enforce';
      } else if (proto.securityStatus === 'authenticated') {
        map[proto.id] = 'audit';
      } else {
        map[proto.id] = 'block';
      }
    } else if (preset === 'browser-native') {
      if (proto.browserNative && (proto.securityStatus === 'encrypted' || proto.securityStatus === 'authenticated')) {
        map[proto.id] = 'enforce';
      } else if (proto.browserNative && proto.securityStatus === 'plaintext') {
        map[proto.id] = 'block';
      } else {
        map[proto.id] = 'audit';
      }
    } else {
      map[proto.id] = 'audit';
    }
  }
  return map;
}

export function filterNetworkProtocols(
  protocols: readonly NetworkProtocol[],
  policyMap: Record<string, ProtocolPolicyAction>,
  filter: ProtocolFilter
): NetworkProtocol[] {
  const q = (filter.query ?? '').trim().toLowerCase();
  return protocols.filter((p) => {
    if (filter.osiLayer && filter.osiLayer !== 'all' && p.osiLayer !== filter.osiLayer) {
      return false;
    }
    if (
      filter.securityStatus &&
      filter.securityStatus !== 'all' &&
      p.securityStatus !== filter.securityStatus
    ) {
      return false;
    }
    if (filter.browserNativeOnly && !p.browserNative) {
      return false;
    }
    if (filter.policyAction && filter.policyAction !== 'all') {
      const action = policyMap[p.id] ?? 'audit';
      if (action !== filter.policyAction) return false;
    }
    if (q.length > 0) {
      const hay = `${p.acronym} ${p.name} ${p.category} ${p.ports} ${p.rfc} ${p.transport} ${p.summary}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export function computeProtocolSummary(
  protocols: readonly NetworkProtocol[],
  policyMap: Record<string, ProtocolPolicyAction>
): ProtocolSummary {
  const total = protocols.length;
  let enforced = 0;
  let audited = 0;
  let blocked = 0;
  let encryptedCount = 0;
  let authenticatedCount = 0;
  let plaintextCount = 0;
  let legacyCount = 0;
  let browserNativeCount = 0;
  let legacyBlocked = 0;

  for (const p of protocols) {
    const action = policyMap[p.id] ?? 'audit';
    if (action === 'enforce') enforced += 1;
    else if (action === 'block') blocked += 1;
    else audited += 1;

    if (p.securityStatus === 'encrypted') encryptedCount += 1;
    else if (p.securityStatus === 'authenticated') authenticatedCount += 1;
    else if (p.securityStatus === 'plaintext') plaintextCount += 1;
    else {
      legacyCount += 1;
      if (action === 'block') legacyBlocked += 1;
    }

    if (p.browserNative) browserNativeCount += 1;
  }

  return {
    total,
    enforced,
    audited,
    blocked,
    encryptedCount,
    authenticatedCount,
    plaintextCount,
    legacyCount,
    browserNativeCount,
    encryptedCoveragePct:
      total > 0 ? Math.round(((encryptedCount + authenticatedCount) / total) * 100) : 0,
    legacyBlockedPct: legacyCount > 0 ? Math.round((legacyBlocked / legacyCount) * 100) : 100,
  };
}

export function getLayerComplianceStats(
  protocols: readonly NetworkProtocol[],
  policyMap: Record<string, ProtocolPolicyAction>
): Array<{
  layer: OsiLayerNumber;
  name: string;
  pdu: string;
  total: number;
  enforced: number;
  blocked: number;
  audited: number;
}> {
  return OSI_LAYERS.map((meta) => {
    const group = protocols.filter((p) => p.osiLayer === meta.layer);
    let enforced = 0;
    let blocked = 0;
    let audited = 0;
    for (const p of group) {
      const action = policyMap[p.id] ?? 'audit';
      if (action === 'enforce') enforced += 1;
      else if (action === 'block') blocked += 1;
      else audited += 1;
    }
    return {
      layer: meta.layer,
      name: meta.name,
      pdu: meta.pdu,
      total: group.length,
      enforced,
      blocked,
      audited,
    };
  });
}

export function buildEncapsulationStack(protocolId: string): EncapsulationLayer[] {
  const target = NETWORK_PROTOCOLS.find((p) => p.id === protocolId) ?? NETWORK_PROTOCOLS[0];
  const isSecureL4 =
    target.id === 'https' ||
    target.id === 'http3' ||
    target.id === 'http2' ||
    target.id === 'wss' ||
    target.id === 'rtsps' ||
    target.id === 'onvif-t' ||
    target.id === 'doh' ||
    target.id === 'dot' ||
    target.id === 'smtps' ||
    target.id === 'imaps' ||
    target.id === 'pop3s' ||
    target.id === 'ldaps' ||
    target.id === 'mqtts' ||
    target.id === 'grpc' ||
    target.id === 'sip' ||
    target.id === 'amqp' ||
    target.id === 'syslog-tls';

  const isWebRtc = target.id === 'webrtc' || target.id === 'srtp';
  const isQuic = target.id === 'http3' || target.id === 'quic';
  const isSsh = target.id === 'ssh' || target.id === 'sftp';

  const l6 = isWebRtc
    ? { protocol: 'VP8 / H.264 / Opus Media Payload', note: 'Codec framing inside SRTP', protected: true }
    : target.osiLayer === 6
    ? { protocol: `${target.acronym} (${target.name})`, note: target.hardeningGuidance, protected: target.securityStatus !== 'plaintext' }
    : { protocol: 'UTF-8 / Protobuf / X.509 Certs', note: 'Typed serialization & certificate identity', protected: isSecureL4 || isSsh };

  const l5 = isWebRtc
    ? { protocol: 'ICE / SDP / STUN / TURN', note: 'Authenticated signaling & NAT traversal', protected: true }
    : isSsh
    ? { protocol: 'SSH Channel Multiplexing', note: 'Authenticated encrypted interactive session', protected: true }
    : target.osiLayer === 5
    ? { protocol: `${target.acronym} (${target.name})`, note: target.hardeningGuidance, protected: target.securityStatus === 'encrypted' || target.securityStatus === 'authenticated' }
    : { protocol: 'Session State / Keep-Alive', note: 'Managed connection lifecycle & resumption', protected: isSecureL4 };

  const l4 = isQuic
    ? { protocol: 'QUIC (UDP 443) + Built-in TLS 1.3', note: 'Encrypted multiplexed streams', protected: true }
    : isWebRtc
    ? { protocol: 'UDP + DTLS 1.3 + SRTP', note: 'Mandatory media & data-channel encryption', protected: true }
    : target.osiLayer === 4
    ? { protocol: `${target.acronym} (${target.ports})`, note: target.hardeningGuidance, protected: target.securityStatus === 'encrypted' || target.securityStatus === 'authenticated' }
    : isSecureL4
    ? { protocol: `TCP (${target.ports}) + TLS 1.3`, note: 'Forward-secret authenticated transport', protected: true }
    : { protocol: `${target.transport} (${target.ports})`, note: target.securityStatus === 'legacy' || target.securityStatus === 'plaintext' ? 'Unencrypted payload — wrap in TLS/IPsec' : target.hardeningGuidance, protected: target.securityStatus === 'encrypted' || target.securityStatus === 'authenticated' };

  const l7Label =
    target.osiLayer === 7
      ? `${target.acronym} (${target.name})`
      : `Application Payload carrying ${target.acronym}`;

  return [
    {
      layer: 7,
      layerName: 'Application',
      pdu: 'Data',
      protocol: l7Label,
      securityNote: target.hardeningGuidance,
      protected: target.securityStatus === 'encrypted' || target.securityStatus === 'authenticated',
    },
    {
      layer: 6,
      layerName: 'Presentation',
      pdu: 'Data',
      protocol: l6.protocol,
      securityNote: l6.note,
      protected: l6.protected,
    },
    {
      layer: 5,
      layerName: 'Session',
      pdu: 'Data',
      protocol: l5.protocol,
      securityNote: l5.note,
      protected: l5.protected,
    },
    {
      layer: 4,
      layerName: 'Transport',
      pdu: isQuic || isWebRtc ? 'Datagram' : 'Segment',
      protocol: l4.protocol,
      securityNote: l4.note,
      protected: l4.protected,
    },
    {
      layer: 3,
      layerName: 'Network',
      pdu: 'Packet',
      protocol: 'IPv6 / IPv4 (+ optional IPsec ESP)',
      securityNote: 'Logical routing with BCP 38 anti-spoofing and optional IPsec tunnel',
      protected: true,
    },
    {
      layer: 2,
      layerName: 'Data Link',
      pdu: 'Frame',
      protocol: 'Ethernet 802.3 / 802.1Q VLAN / WPA3 / MACsec',
      securityNote: 'Isolated VLAN boundary with link-layer encryption on wireless/backbone',
      protected: true,
    },
    {
      layer: 1,
      layerName: 'Physical',
      pdu: 'Bit / Symbol',
      protocol: '10GBASE-T Copper / Optical Fiber / 802.11ax RF',
      securityNote: 'Controlled physical plant & power-managed RF perimeter',
      protected: false,
    },
  ];
}
