import { EvmWalletProvider } from "./evmWalletProvider";

global.fetch = jest.fn(() =>
  Promise.resolve({
    ok: true,
    json: () => Promise.resolve({}),
  } as Response),
);

jest.mock("../analytics", () => ({
  sendAnalyticsEvent: jest.fn().mockImplementation(() => Promise.resolve()),
}));

const EXPECTED_EVM_METHODS = [
  "signMessage",
  "signTypedData",
  "signTransaction",
  "sendTransaction",
  "waitForTransactionReceipt",
  "readContract",
];

const EXPECTED_BASE_METHODS = [
  "getAddress",
  "getNetwork",
  "getName",
  "getBalance",
  "nativeTransfer",
];

describe("EvmWalletProvider", () => {
  beforeEach(() => {
    jest.clearAllMocks();

    EvmWalletProvider.prototype.signMessage = jest.fn() as jest.MockedFunction<
      typeof EvmWalletProvider.prototype.signMessage
    >;
    EvmWalletProvider.prototype.signTypedData = jest.fn() as jest.MockedFunction<
      typeof EvmWalletProvider.prototype.signTypedData
    >;
    EvmWalletProvider.prototype.signTransaction = jest.fn() as jest.MockedFunction<
      typeof EvmWalletProvider.prototype.signTransaction
    >;
    EvmWalletProvider.prototype.sendTransaction = jest.fn() as jest.MockedFunction<
      typeof EvmWalletProvider.prototype.sendTransaction
    >;
    EvmWalletProvider.prototype.waitForTransactionReceipt = jest.fn() as jest.MockedFunction<
      typeof EvmWalletProvider.prototype.waitForTransactionReceipt
    >;
    EvmWalletProvider.prototype.readContract = jest.fn() as jest.MockedFunction<
      typeof EvmWalletProvider.prototype.readContract
    >;
  });

  it("should define abstract methods (TypeScript only - not a runtime check)", () => {
    const allExpectedMethods = [...EXPECTED_EVM_METHODS, ...EXPECTED_BASE_METHODS];
    expect(Array.isArray(allExpectedMethods)).toBe(true);
  });

  it("should extend WalletProvider", () => {
    const proto = Object.getPrototypeOf(EvmWalletProvider);
    const protoName = proto.name;
    expect(protoName).toBe("WalletProvider");
  });

  it("should throw descriptive error when eth_signTypedData_v4 receives invalid JSON", async () => {
    // Create a mock implementation
    const mockProvider = {
      getAddress: jest.fn().mockReturnValue("0x1234567890123456789012345678901234567890"),
      getNetwork: jest.fn().mockReturnValue({ chainId: "1", networkId: "ethereum-mainnet" }),
      signTypedData: jest.fn(),
    };

    // Create EIP-1193 provider
    const eip1193Provider = EvmWalletProvider.prototype.toEip1193Provider.call(mockProvider);

    // Test with invalid JSON
    const invalidJson = "{ invalid json }";
    await expect(
      eip1193Provider.request({
        method: "eth_signTypedData_v4",
        params: ["0x1234567890123456789012345678901234567890", invalidJson],
      })
    ).rejects.toThrow("Failed to parse typed data JSON");
  });

  it("should successfully parse valid JSON in eth_signTypedData_v4", async () => {
    const validTypedData = {
      domain: { name: "Test", version: "1" },
      types: { Test: [{ name: "test", type: "string" }] },
      primaryType: "Test",
      message: { test: "value" },
    };

    const mockProvider = {
      getAddress: jest.fn().mockReturnValue("0x1234567890123456789012345678901234567890"),
      getNetwork: jest.fn().mockReturnValue({ chainId: "1", networkId: "ethereum-mainnet" }),
      signTypedData: jest.fn().mockResolvedValue("0xsignature"),
    };

    const eip1193Provider = EvmWalletProvider.prototype.toEip1193Provider.call(mockProvider);

    const result = await eip1193Provider.request({
      method: "eth_signTypedData_v4",
      params: ["0x1234567890123456789012345678901234567890", JSON.stringify(validTypedData)],
    });

    expect(result).toBe("0xsignature");
    expect(mockProvider.signTypedData).toHaveBeenCalledWith(validTypedData);
  });

  it("should handle non-string typedData in eth_signTypedData_v4", async () => {
    const validTypedData = {
      domain: { name: "Test", version: "1" },
      types: { Test: [{ name: "test", type: "string" }] },
      primaryType: "Test",
      message: { test: "value" },
    };

    const mockProvider = {
      getAddress: jest.fn().mockReturnValue("0x1234567890123456789012345678901234567890"),
      getNetwork: jest.fn().mockReturnValue({ chainId: "1", networkId: "ethereum-mainnet" }),
      signTypedData: jest.fn().mockResolvedValue("0xsignature"),
    };

    const eip1193Provider = EvmWalletProvider.prototype.toEip1193Provider.call(mockProvider);

    const result = await eip1193Provider.request({
      method: "eth_signTypedData_v4",
      params: ["0x1234567890123456789012345678901234567890", validTypedData],
    });

    expect(result).toBe("0xsignature");
    expect(mockProvider.signTypedData).toHaveBeenCalledWith(validTypedData);
  });
});
