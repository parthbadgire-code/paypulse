/**
 * Program IDL in camelCase format in order to be used in JS/TS.
 *
 * Note that this is only a type helper and is not the actual IDL. The original
 * IDL can be found at `target/idl/paypulse.json`.
 */
export type Paypulse = {
  "address": "ESojaci83vnvNHYboJEuE2RPnZneC9yX6q7zMUPDuF1n",
  "metadata": {
    "name": "paypulse",
    "version": "0.1.0",
    "spec": "0.1.0",
    "description": "PayPulse - Conditional Group Payment Protocol on Solana"
  },
  "instructions": [
    {
      "name": "claimRefund",
      "docs": [
        "IX-05: return a contributor's deposit from an expired pool."
      ],
      "discriminator": [
        15,
        16,
        30,
        161,
        255,
        228,
        97,
        60
      ],
      "accounts": [
        {
          "name": "contributor",
          "signer": true,
          "relations": [
            "contributionRecord"
          ]
        },
        {
          "name": "pool",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  111,
                  111,
                  108
                ]
              },
              {
                "kind": "account",
                "path": "pool.organizer",
                "account": "pool"
              },
              {
                "kind": "account",
                "path": "pool.pool_id",
                "account": "pool"
              }
            ]
          }
        },
        {
          "name": "poolVault",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  118,
                  97,
                  117,
                  108,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "pool"
              }
            ]
          }
        },
        {
          "name": "contributorUsdc",
          "writable": true
        },
        {
          "name": "contributionRecord",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  99,
                  111,
                  110,
                  116,
                  114,
                  105,
                  98,
                  117,
                  116,
                  105,
                  111,
                  110
                ]
              },
              {
                "kind": "account",
                "path": "pool"
              },
              {
                "kind": "account",
                "path": "contribution_record.contributor",
                "account": "contributionRecord"
              }
            ]
          }
        },
        {
          "name": "tokenProgram",
          "address": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"
        }
      ],
      "args": []
    },
    {
      "name": "contribute",
      "docs": [
        "IX-02: deposit USDC into a pool that is still funding."
      ],
      "discriminator": [
        82,
        33,
        68,
        131,
        32,
        0,
        205,
        95
      ],
      "accounts": [
        {
          "name": "contributor",
          "writable": true,
          "signer": true
        },
        {
          "name": "pool",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  111,
                  111,
                  108
                ]
              },
              {
                "kind": "account",
                "path": "pool.organizer",
                "account": "pool"
              },
              {
                "kind": "account",
                "path": "pool.pool_id",
                "account": "pool"
              }
            ]
          }
        },
        {
          "name": "poolVault",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  118,
                  97,
                  117,
                  108,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "pool"
              }
            ]
          }
        },
        {
          "name": "contributorUsdc",
          "writable": true
        },
        {
          "name": "contributionRecord",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  99,
                  111,
                  110,
                  116,
                  114,
                  105,
                  98,
                  117,
                  116,
                  105,
                  111,
                  110
                ]
              },
              {
                "kind": "account",
                "path": "pool"
              },
              {
                "kind": "account",
                "path": "contributor"
              }
            ]
          }
        },
        {
          "name": "tokenProgram",
          "address": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "amount",
          "type": "u64"
        }
      ]
    },
    {
      "name": "createPool",
      "docs": [
        "IX-01: open a titled pool with a target, a deadline and a recipient."
      ],
      "discriminator": [
        233,
        146,
        209,
        142,
        207,
        104,
        64,
        188
      ],
      "accounts": [
        {
          "name": "organizer",
          "writable": true,
          "signer": true
        },
        {
          "name": "recipient"
        },
        {
          "name": "usdcMint"
        },
        {
          "name": "pool",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  111,
                  111,
                  108
                ]
              },
              {
                "kind": "account",
                "path": "organizer"
              },
              {
                "kind": "arg",
                "path": "poolId"
              }
            ]
          }
        },
        {
          "name": "poolVault",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  118,
                  97,
                  117,
                  108,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "pool"
              }
            ]
          }
        },
        {
          "name": "tokenProgram",
          "address": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "poolId",
          "type": "u64"
        },
        {
          "name": "targetAmount",
          "type": "u64"
        },
        {
          "name": "deadline",
          "type": "i64"
        },
        {
          "name": "title",
          "type": "string"
        }
      ]
    },
    {
      "name": "expirePool",
      "docs": [
        "IX-04: mark an underfunded pool expired once its deadline has arrived."
      ],
      "discriminator": [
        197,
        132,
        108,
        174,
        19,
        201,
        67,
        78
      ],
      "accounts": [
        {
          "name": "caller",
          "signer": true
        },
        {
          "name": "pool",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  111,
                  111,
                  108
                ]
              },
              {
                "kind": "account",
                "path": "pool.organizer",
                "account": "pool"
              },
              {
                "kind": "account",
                "path": "pool.pool_id",
                "account": "pool"
              }
            ]
          }
        }
      ],
      "args": []
    },
    {
      "name": "settlePool",
      "docs": [
        "IX-03: pay a fully funded pool out to its recipient."
      ],
      "discriminator": [
        186,
        11,
        231,
        111,
        242,
        241,
        203,
        64
      ],
      "accounts": [
        {
          "name": "recipient",
          "signer": true,
          "relations": [
            "pool"
          ]
        },
        {
          "name": "pool",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  111,
                  111,
                  108
                ]
              },
              {
                "kind": "account",
                "path": "pool.organizer",
                "account": "pool"
              },
              {
                "kind": "account",
                "path": "pool.pool_id",
                "account": "pool"
              }
            ]
          }
        },
        {
          "name": "poolVault",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  118,
                  97,
                  117,
                  108,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "pool"
              }
            ]
          }
        },
        {
          "name": "recipientUsdc",
          "writable": true
        },
        {
          "name": "tokenProgram",
          "address": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"
        }
      ],
      "args": []
    }
  ],
  "accounts": [
    {
      "name": "contributionRecord",
      "discriminator": [
        15,
        18,
        241,
        137,
        218,
        174,
        115,
        119
      ]
    },
    {
      "name": "pool",
      "discriminator": [
        241,
        154,
        109,
        4,
        17,
        177,
        109,
        188
      ]
    }
  ],
  "events": [
    {
      "name": "contributionMade",
      "discriminator": [
        81,
        218,
        72,
        109,
        93,
        96,
        131,
        199
      ]
    },
    {
      "name": "poolCreated",
      "discriminator": [
        202,
        44,
        41,
        88,
        104,
        220,
        157,
        82
      ]
    },
    {
      "name": "poolExpired",
      "discriminator": [
        115,
        21,
        47,
        101,
        131,
        21,
        67,
        210
      ]
    },
    {
      "name": "poolSettled",
      "discriminator": [
        71,
        220,
        136,
        147,
        65,
        185,
        90,
        47
      ]
    },
    {
      "name": "refundClaimed",
      "discriminator": [
        136,
        64,
        242,
        99,
        4,
        244,
        208,
        130
      ]
    }
  ],
  "errors": [
    {
      "code": 6000,
      "name": "invalidTargetAmount",
      "msg": "Target amount must be greater than zero."
    },
    {
      "code": 6001,
      "name": "deadlineInPast",
      "msg": "Deadline must be in the future."
    },
    {
      "code": 6002,
      "name": "zeroContributionAmount",
      "msg": "Contribution amount must be greater than zero."
    },
    {
      "code": 6003,
      "name": "poolNotFunding",
      "msg": "Payment pool is not currently in an active funding state."
    },
    {
      "code": 6004,
      "name": "poolDeadlinePassed",
      "msg": "The deadline for this payment pool has already passed."
    },
    {
      "code": 6005,
      "name": "contributionExceedsTarget",
      "msg": "Contribution exceeds the remaining required amount to reach target."
    },
    {
      "code": 6006,
      "name": "unauthorizedRecipient",
      "msg": "Only the designated recipient can settle this pool."
    },
    {
      "code": 6007,
      "name": "targetNotReached",
      "msg": "Funding target has not been reached yet."
    },
    {
      "code": 6008,
      "name": "deadlineNotReached",
      "msg": "Pool deadline has not yet arrived."
    },
    {
      "code": 6009,
      "name": "targetAlreadyReached",
      "msg": "Funding target was successfully reached; cannot expire pool."
    },
    {
      "code": 6010,
      "name": "unauthorizedContributor",
      "msg": "Only the contributor can claim a refund for their own deposit."
    },
    {
      "code": 6011,
      "name": "poolNotExpired",
      "msg": "Refunds can only be claimed on expired pools."
    },
    {
      "code": 6012,
      "name": "nothingToRefund",
      "msg": "No refundable balance found or refund has already been claimed."
    },
    {
      "code": 6013,
      "name": "mathOverflow",
      "msg": "Arithmetic overflow."
    },
    {
      "code": 6014,
      "name": "emptyTitle",
      "msg": "Pool title must not be empty."
    },
    {
      "code": 6015,
      "name": "titleTooLong",
      "msg": "Pool title is longer than 64 bytes."
    }
  ],
  "types": [
    {
      "name": "contributionMade",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "pool",
            "type": "pubkey"
          },
          {
            "name": "contributor",
            "type": "pubkey"
          },
          {
            "name": "amount",
            "type": "u64"
          },
          {
            "name": "contributorTotal",
            "docs": [
              "The contributor's recorded deposit after this contribution."
            ],
            "type": "u64"
          },
          {
            "name": "poolTotal",
            "docs": [
              "The pool's recorded deposits after this contribution."
            ],
            "type": "u64"
          }
        ]
      }
    },
    {
      "name": "contributionRecord",
      "docs": [
        "What one wallet has deposited into one pool.",
        "",
        "PDA: `[\"contribution\", pool, contributor]`"
      ],
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "pool",
            "type": "pubkey"
          },
          {
            "name": "contributor",
            "type": "pubkey"
          },
          {
            "name": "amount",
            "docs": [
              "Sum of this wallet's deposits, in base units."
            ],
            "type": "u64"
          },
          {
            "name": "refunded",
            "docs": [
              "Set once the deposit has been paid back after expiry."
            ],
            "type": "bool"
          },
          {
            "name": "bump",
            "type": "u8"
          }
        ]
      }
    },
    {
      "name": "pool",
      "docs": [
        "A group payment pool.",
        "",
        "PDA: `[\"pool\", organizer, pool_id.to_le_bytes()]`"
      ],
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "organizer",
            "docs": [
              "Wallet that created the pool. It has no authority over the funds."
            ],
            "type": "pubkey"
          },
          {
            "name": "recipient",
            "docs": [
              "Only wallet that can settle the pool."
            ],
            "type": "pubkey"
          },
          {
            "name": "usdcMint",
            "docs": [
              "Mint every deposit and payout must use."
            ],
            "type": "pubkey"
          },
          {
            "name": "poolId",
            "docs": [
              "Identifier chosen by the organizer, unique per organizer."
            ],
            "type": "u64"
          },
          {
            "name": "targetAmount",
            "docs": [
              "Exact amount, in base units, the pool must reach to settle."
            ],
            "type": "u64"
          },
          {
            "name": "totalContributed",
            "docs": [
              "Sum of all deposits, in base units."
            ],
            "type": "u64"
          },
          {
            "name": "totalRefunded",
            "docs": [
              "Sum of all refunds paid after expiry, in base units."
            ],
            "type": "u64"
          },
          {
            "name": "deadline",
            "docs": [
              "Unix timestamp from which contributions are refused."
            ],
            "type": "i64"
          },
          {
            "name": "status",
            "type": {
              "defined": {
                "name": "poolStatus"
              }
            }
          },
          {
            "name": "bump",
            "type": "u8"
          },
          {
            "name": "vaultBump",
            "type": "u8"
          },
          {
            "name": "title",
            "docs": [
              "What the pool is for, as the organizer named it. Never empty."
            ],
            "type": "string"
          }
        ]
      }
    },
    {
      "name": "poolCreated",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "pool",
            "type": "pubkey"
          },
          {
            "name": "organizer",
            "type": "pubkey"
          },
          {
            "name": "recipient",
            "type": "pubkey"
          },
          {
            "name": "usdcMint",
            "type": "pubkey"
          },
          {
            "name": "poolId",
            "type": "u64"
          },
          {
            "name": "targetAmount",
            "type": "u64"
          },
          {
            "name": "deadline",
            "type": "i64"
          },
          {
            "name": "title",
            "type": "string"
          }
        ]
      }
    },
    {
      "name": "poolExpired",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "pool",
            "type": "pubkey"
          },
          {
            "name": "totalContributed",
            "type": "u64"
          }
        ]
      }
    },
    {
      "name": "poolSettled",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "pool",
            "type": "pubkey"
          },
          {
            "name": "recipient",
            "type": "pubkey"
          },
          {
            "name": "amount",
            "type": "u64"
          }
        ]
      }
    },
    {
      "name": "poolStatus",
      "docs": [
        "Lifecycle of a pool. `Settled` and `Expired` are terminal."
      ],
      "type": {
        "kind": "enum",
        "variants": [
          {
            "name": "funding"
          },
          {
            "name": "settled"
          },
          {
            "name": "expired"
          }
        ]
      }
    },
    {
      "name": "refundClaimed",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "pool",
            "type": "pubkey"
          },
          {
            "name": "contributor",
            "type": "pubkey"
          },
          {
            "name": "amount",
            "type": "u64"
          }
        ]
      }
    }
  ],
  "constants": [
    {
      "name": "contributionSeed",
      "docs": [
        "Seed prefix of a [`ContributionRecord`](crate::state::ContributionRecord) account."
      ],
      "type": "bytes",
      "value": "[99, 111, 110, 116, 114, 105, 98, 117, 116, 105, 111, 110]"
    },
    {
      "name": "maxTitleLen",
      "docs": [
        "Longest pool title the program stores, in UTF-8 bytes."
      ],
      "type": "u32",
      "value": "64"
    },
    {
      "name": "poolSeed",
      "docs": [
        "Seed prefix of a [`Pool`](crate::state::Pool) account."
      ],
      "type": "bytes",
      "value": "[112, 111, 111, 108]"
    },
    {
      "name": "vaultSeed",
      "docs": [
        "Seed prefix of the token account that holds a pool's USDC."
      ],
      "type": "bytes",
      "value": "[118, 97, 117, 108, 116]"
    }
  ]
};
