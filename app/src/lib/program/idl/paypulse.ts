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
      "name": "cancelPool",
      "docs": [
        "IX-06: let the organizer withdraw a pool nobody has paid into."
      ],
      "discriminator": [
        211,
        11,
        27,
        100,
        252,
        115,
        57,
        77
      ],
      "accounts": [
        {
          "name": "organizer",
          "writable": true,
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
          "name": "usdcMint",
          "writable": true
        },
        {
          "name": "tokenProgram",
          "address": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"
        }
      ],
      "args": []
    },
    {
      "name": "claimRefund",
      "docs": [
        "IX-05: return a contributor's deposit from an expired pool. Anyone can",
        "send it; the money only ever goes to the contributor."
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
          "name": "caller",
          "docs": [
            "Whoever sends the refund. It can be anyone, because the money can only",
            "go to the contributor."
          ],
          "signer": true
        },
        {
          "name": "contributor",
          "writable": true,
          "relations": [
            "contributionRecord"
          ]
        },
        {
          "name": "organizer",
          "writable": true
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
          "name": "usdcMint",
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
          "name": "contributorUsdc",
          "writable": true
        },
        {
          "name": "tokenProgram",
          "address": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"
        }
      ],
      "args": []
    },
    {
      "name": "closeRecord",
      "docs": [
        "IX-07: let a contributor reclaim their record's rent after the pool",
        "has paid out."
      ],
      "discriminator": [
        111,
        192,
        122,
        188,
        38,
        234,
        242,
        249
      ],
      "accounts": [
        {
          "name": "contributor",
          "writable": true,
          "signer": true,
          "relations": [
            "contributionRecord"
          ]
        },
        {
          "name": "pool",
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
        }
      ],
      "args": []
    },
    {
      "name": "contribute",
      "docs": [
        "IX-02: deposit USDC into a pool that is still funding, with an",
        "optional note that is published in the event."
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
        },
        {
          "name": "note",
          "type": "string"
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
          "name": "usdcMint",
          "address": "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v"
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
        "IX-04: mark a pool expired once its deadline has arrived, if it is",
        "underfunded or was left uncollected past the grace period."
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
          "name": "organizer",
          "writable": true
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
          "name": "usdcMint",
          "writable": true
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
      "name": "poolCancelled",
      "discriminator": [
        204,
        15,
        86,
        4,
        124,
        97,
        170,
        173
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
      "name": "gracePeriodNotOver",
      "msg": "A fully funded pool can only be expired 7 days after its deadline."
    },
    {
      "code": 6010,
      "name": "contributorMismatch",
      "msg": "A refund can only be paid to the contributor who made the deposit."
    },
    {
      "code": 6011,
      "name": "poolNotExpired",
      "msg": "Refunds can only be claimed on expired pools."
    },
    {
      "code": 6012,
      "name": "mathOverflow",
      "msg": "Arithmetic overflow."
    },
    {
      "code": 6013,
      "name": "emptyTitle",
      "msg": "Pool title must not be empty."
    },
    {
      "code": 6014,
      "name": "titleTooLong",
      "msg": "Pool title is longer than 64 bytes."
    },
    {
      "code": 6015,
      "name": "unsupportedMint",
      "msg": "Pools can only be opened in USDC."
    },
    {
      "code": 6016,
      "name": "contributionBelowMinimum",
      "msg": "Contribution is below the 1 USDC minimum and is not the exact remaining amount."
    },
    {
      "code": 6017,
      "name": "noteTooLong",
      "msg": "Contribution note is longer than 80 bytes."
    },
    {
      "code": 6018,
      "name": "unauthorizedOrganizer",
      "msg": "Only the organizer can cancel this pool."
    },
    {
      "code": 6019,
      "name": "poolHasContributions",
      "msg": "A pool that holds contributions cannot be cancelled."
    },
    {
      "code": 6020,
      "name": "poolAlreadyCancelled",
      "msg": "This pool has already been cancelled."
    },
    {
      "code": 6021,
      "name": "poolNotSettled",
      "msg": "A contribution record can only be closed after its pool has paid out."
    },
    {
      "code": 6022,
      "name": "refundAccountNotAssociated",
      "msg": "A refund sent for someone else must go to their associated USDC account."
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
            "name": "note",
            "docs": [
              "What the contributor wrote with this deposit. May be empty."
            ],
            "type": "string"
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
        "What one wallet has deposited into one pool. Closed when the deposit is",
        "refunded, or by its contributor once the pool has paid out, so an existing",
        "record always holds a positive amount.",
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
      "name": "poolCancelled",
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
        "Lifecycle of a pool. Every state but `Funding` is final, except that an",
        "`Expired` pool nobody ever paid into can still be `Cancelled`."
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
          },
          {
            "name": "cancelled"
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
      "name": "maxNoteLen",
      "docs": [
        "Longest note a contributor can attach to a deposit, in UTF-8 bytes."
      ],
      "type": "u32",
      "value": "80"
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
      "name": "minContribution",
      "docs": [
        "Smallest deposit a pool accepts, in base units (1 USDC), unless the deposit",
        "is exactly the amount the pool still needs."
      ],
      "type": "u64",
      "value": "1000000"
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
      "name": "settlementGracePeriod",
      "docs": [
        "Seconds after the deadline during which only the recipient can close a",
        "fully funded pool (7 days). After that anyone can expire it for refunds."
      ],
      "type": "i64",
      "value": "604800"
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
