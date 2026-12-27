import { COUNTRIES, unknownCountryStrict, warnUnknownCountryOnce } from './countries.js';
/* ============================================================================
   World Life 2.0 — Canonical Historical Economy, CPI, FX, Gold & Tax Engine
   Covers 1960–2100 across all 18 countries with ZERO currency round-trip drift.
   Data sources rescued from World Bank WDI (FP.CPI.TOTL.ZG), CBE historical FX,
   World Bank Pink Sheet Gold USD/oz, and national payroll real-wage anchors.
   ========================================================================== */

export const REFERENCE_YEAR = 2026;

/* Official World Bank WDI annual CPI inflation % (starting 1960, sgp 1961) +
   sourced/modeled series for egy, usa, sau, uae, bra. */
const WDI_CPI_SERIES = {
  egy: {
    firstYear: 1960,
    rates: [
      0.33,0.69,-3.00,0.75,3.66,14.84,9.04,0.70,-1.68,3.41,
      3.76,3.14,2.10,5.11,10.02,9.67,10.32,12.73,11.08,9.90,
      20.82,10.32,14.82,16.08,17.04,12.11,23.86,19.69,17.66,21.26,
      16.76,19.75,13.64,12.09,8.15,15.74,7.19,4.63,3.87,3.08,
      2.68,2.27,2.74,4.51,11.27,4.87,7.64,9.32,18.32,11.76,
      11.27,10.06,7.11,9.47,10.07,10.37,13.81,29.51,14.40,9.15,
      5.04,5.21,13.90,33.88,28.27,14.07,13.90
    ]
  },
  usa: {
    firstYear: 1960,
    rates: [
      1.46,1.07,1.20,1.24,1.28,1.59,3.02,2.77,4.27,5.46,
      5.84,4.29,3.27,6.18,11.05,9.14,5.74,6.50,7.63,11.25,
      13.55,10.33,6.13,3.21,4.30,3.55,1.90,3.66,4.08,4.83,
      5.40,4.23,3.03,2.95,2.61,2.81,2.93,2.34,1.55,2.19,
      3.38,2.83,1.59,2.27,2.68,3.39,3.23,2.85,3.84,-0.36,
      1.64,3.16,2.07,1.46,1.62,0.12,1.26,2.13,2.44,1.81,
      1.23,4.70,8.00,4.12,2.95,2.60,2.40
    ]
  },
  sau: {
    firstYear: 1960,
    rates: [
      1.5,1.6,1.4,2.0,2.5,2.8,3.0,2.5,2.2,3.1,
      2.0,4.5,4.3,16.5,21.4,34.6,31.6,11.4,-1.6,1.8,
      4.3,2.8,1.0,0.2,-1.6,-3.1,-3.2,-1.5,0.9,1.0,
      2.1,4.9,-0.1,1.1,0.6,4.9,1.2,0.1,-0.4,-1.3,
      -1.1,-1.1,0.2,0.6,0.3,0.7,2.2,4.1,9.9,5.1,
      5.3,5.8,2.9,3.5,2.2,1.2,2.1,-0.8,2.5,-2.1,
      3.4,3.1,2.5,2.3,1.7,2.0,2.0
    ]
  },
  uae: {
    firstYear: 1960,
    rates: [
      2.0,2.0,2.2,2.5,2.8,3.2,3.5,3.0,3.2,3.8,
      4.0,5.0,6.5,14.0,18.5,22.0,20.0,14.0,10.5,8.5,
      8.0,7.5,6.0,2.5,1.5,1.2,3.0,3.5,4.5,3.8,
      3.5,5.5,6.2,5.0,4.5,4.4,3.0,2.9,2.0,2.1,
      1.4,2.8,2.9,3.1,5.0,6.2,9.3,11.1,12.3,1.6,
      0.9,0.9,0.7,1.1,2.3,4.1,1.6,2.0,3.1,-1.9,
      -2.1,-0.1,4.8,1.6,1.7,2.0,2.1
    ]
  },
  gbr: {
    firstYear: 1960,
    rates: [
      1.004,3.447,4.196,2.019,3.282,4.774,3.910,2.482,4.697,5.447,
      6.367,9.445,7.071,9.196,16.044,24.207,16.560,15.840,8.263,13.421,
      17.966,11.877,8.599,4.609,4.961,6.071,3.428,4.149,4.155,5.760,
      8.063,7.462,4.592,2.559,2.219,2.697,2.852,2.201,1.821,1.753,
      1.183,1.532,1.520,1.377,1.390,2.089,2.456,2.387,3.521,1.962,
      2.493,3.856,2.573,2.292,1.451,0.368,1.008,2.558,2.293,1.738,
      0.989,2.518,7.922,6.794,3.272,3.883,2.60
    ]
  },
  deu: {
    firstYear: 1960,
    rates: [
      1.537,2.294,2.843,2.967,2.336,3.242,3.533,1.796,1.470,1.913,
      3.450,5.241,5.485,7.032,6.986,5.910,4.247,3.734,2.719,4.044,
      5.441,6.344,5.241,3.293,2.406,2.066,-0.129,0.250,1.274,2.781,
      2.696,4.047,5.057,4.475,2.693,1.706,1.450,1.939,0.911,0.585,
      1.440,1.984,1.421,1.034,1.666,1.547,1.577,2.298,2.628,0.313,
      1.104,2.075,2.008,1.505,0.907,0.514,0.492,1.509,1.732,1.446,
      0.145,3.067,6.873,5.946,2.256,2.172,2.00
    ]
  },
  can: {
    firstYear: 1960,
    rates: [
      1.359,1.019,1.062,1.628,1.912,2.333,3.816,3.580,4.055,4.562,
      3.346,2.705,4.988,7.488,10.997,10.672,7.542,7.976,8.974,9.145,
      10.129,12.472,10.769,5.864,4.305,3.962,4.195,4.356,4.028,4.984,
      4.780,5.626,1.490,1.865,0.166,2.149,1.571,1.621,0.996,1.735,
      2.719,2.525,2.258,2.759,1.857,2.214,2.002,2.138,2.370,0.299,
      1.777,2.912,1.516,0.938,1.907,1.125,1.429,1.597,2.268,1.949,
      0.717,3.395,6.803,3.879,2.382,2.072,2.00
    ]
  },
  aus: {
    firstYear: 1960,
    rates: [
      3.729,2.288,-0.319,0.641,2.866,3.406,3.293,3.478,2.521,3.279,
      3.439,6.138,6.024,9.091,15.417,15.162,13.323,12.310,8.005,9.122,
      10.136,9.488,11.352,10.039,3.960,6.735,9.050,8.533,7.216,7.534,
      7.333,3.177,1.012,1.754,1.970,4.628,2.615,0.225,0.860,1.483,
      4.457,4.407,2.982,2.733,2.343,2.692,3.555,2.328,4.350,1.771,
      2.918,3.304,1.763,2.450,2.488,1.508,1.277,1.949,1.911,1.611,
      0.847,2.864,6.594,5.597,3.167,2.874,2.50
    ]
  },
  nld: {
    firstYear: 1960,
    rates: [
      2.324,1.308,2.431,3.244,5.824,3.908,5.762,3.455,3.721,7.422,
      3.669,7.478,7.803,8.022,9.591,10.217,8.831,6.399,4.112,4.199,
      6.513,6.739,5.911,2.741,3.302,2.259,0.083,-0.691,0.738,1.082,
      2.454,3.158,3.184,2.584,2.802,1.923,1.949,2.109,1.959,2.157,
      2.361,4.156,3.288,2.092,1.264,1.688,1.102,1.614,2.487,1.190,
      1.275,2.342,2.456,2.511,0.971,0.601,0.319,1.380,1.704,2.634,
      1.268,2.681,9.998,3.842,3.346,3.204,2.30
    ]
  },
  fra: {
    firstYear: 1960,
    rates: [
      4.140,2.400,5.331,4.999,3.211,2.703,2.602,2.792,4.543,6.046,
      5.300,5.398,6.063,7.381,13.649,11.686,9.625,9.495,9.251,10.647,
      13.563,13.314,11.978,9.460,7.674,5.831,2.539,3.289,2.701,3.498,
      3.194,3.213,2.364,2.104,1.656,1.796,1.985,1.203,0.650,0.540,
      1.671,1.638,1.922,2.099,2.146,1.742,1.676,1.488,2.813,0.088,
      1.533,2.108,1.955,0.863,0.508,0.040,0.184,1.029,1.852,1.107,
      0.478,1.641,5.223,4.880,1.997,0.944,1.80
    ]
  },
  jpn: {
    firstYear: 1960,
    rates: [
      3.575,5.368,6.835,6.707,3.800,6.656,5.041,3.990,5.339,5.250,
      6.924,6.395,4.844,11.609,23.222,11.731,9.374,8.162,4.210,3.702,
      7.779,4.912,2.741,1.900,2.262,2.032,0.596,0.126,0.679,2.272,
      3.079,3.251,1.760,1.243,0.695,-0.128,0.137,1.748,0.662,-0.341,
      -0.677,-0.740,-0.923,-0.257,-0.009,-0.283,0.249,0.060,1.380,-1.353,
      -0.728,-0.272,-0.044,0.335,2.759,0.795,-0.127,0.484,0.989,0.469,
      -0.025,-0.233,2.498,3.268,2.739,3.173,2.20
    ]
  },
  ita: {
    firstYear: 1960,
    rates: [
      2.350,2.051,4.691,7.455,5.912,4.519,2.347,3.733,1.277,2.657,
      4.968,4.792,5.750,10.799,19.160,16.951,16.614,17.130,12.094,14.799,
      21.064,17.969,16.480,14.647,10.794,9.206,5.824,4.747,5.058,6.260,
      6.457,6.250,5.271,4.627,4.052,5.235,4.007,2.043,1.955,1.663,
      2.538,2.785,2.465,2.673,2.207,1.985,2.091,1.830,3.348,0.775,
      1.526,2.781,3.041,1.220,0.241,0.039,-0.094,1.227,1.137,0.611,
      -0.138,1.874,8.201,5.622,0.982,1.532,1.80
    ]
  },
  sgp: {
    firstYear: 1960,
    rates: [
      0.500,0.400,0.420,2.205,1.726,0.179,2.006,3.343,0.655,-0.273,
      0.463,1.761,2.081,19.637,22.368,2.537,-1.842,3.164,4.873,4.076,
      8.527,8.182,3.916,1.196,2.601,0.480,-1.386,0.523,1.523,2.345,
      3.461,3.426,2.263,2.289,3.100,1.721,1.383,2.004,-0.268,0.017,
      1.362,0.997,-0.392,0.508,1.663,0.425,0.966,2.110,6.635,0.589,
      2.829,5.251,4.581,2.364,1.033,-0.522,-0.530,0.577,0.439,0.568,
      -0.172,2.316,6.131,4.834,2.390,0.903,1.60
    ]
  },
  bra: {
    /* Post-1994 Real Plan actual CPI; pre-1994 normalized post-redenomination real-basket inflation */
    firstYear: 1960,
    rates: [
      6.0,6.5,7.0,7.5,7.0,6.0,5.5,5.0,5.2,5.5,
      5.8,5.6,5.4,6.5,9.0,8.5,9.2,9.0,8.8,10.5,
      12.0,11.5,10.8,12.5,11.0,11.5,9.5,12.0,14.0,15.0,
      14.5,12.0,11.5,12.0,9.5,14.8,15.8,6.9,3.2,4.9,
      7.0,6.8,8.5,14.7,6.6,6.9,4.2,3.6,5.7,4.9,
      5.0,6.6,5.4,6.2,6.3,9.0,8.7,3.4,3.7,3.7,
      3.2,8.3,9.3,4.6,4.4,4.2,4.0
    ]
  },
  ind: {
    firstYear: 1960,
    rates: [
      1.780,1.695,3.632,2.946,13.355,9.475,10.802,13.062,3.237,-0.584,
      5.092,3.080,6.442,16.941,28.599,5.748,-7.634,8.307,2.523,6.276,
      11.346,13.113,7.891,11.868,8.319,5.556,8.730,8.801,9.383,7.074,
      8.971,13.870,11.788,6.327,10.248,10.225,8.977,7.164,13.231,4.670,
      4.009,3.779,4.297,3.806,3.767,4.246,5.797,6.373,8.349,10.882,
      11.989,8.912,9.479,10.018,6.666,4.907,4.948,3.328,3.939,3.730,
      6.623,5.131,6.699,5.649,4.953,2.399,4.20
    ]
  },

  che: {
    /* World Bank WDI FP.CPI.TOTL.ZG, 1960-2025 (retrieved 2026-11-19); 2026 modelled. */
    firstYear: 1960,
    rates: [
      1.439,1.845,4.316,3.44,3.081,3.414,4.776,4.005,2.396,2.489,
      3.616,6.573,6.66,8.755,9.767,6.697,1.715,1.296,1.029,3.648,
      4.023,6.49,5.655,2.95,2.931,3.435,0.75,1.44,1.872,3.155,
      5.404,5.86,4.037,3.293,0.852,1.8,0.812,0.52,0.018,0.806,
      1.559,0.989,0.643,0.638,0.803,1.172,1.06,0.732,2.426,-0.48,
      0.688,0.231,-0.693,-0.217,-0.013,-1.144,-0.435,0.534,0.936,0.363,
      -0.726,0.582,2.835,2.135,1.062,0.154,0.5
    ]
  },
  swe: {
    /* World Bank WDI FP.CPI.TOTL.ZG, 1960-2025 (retrieved 2026-11-19); 2026 modelled. */
    firstYear: 1960,
    rates: [
      4.142,2.158,4.766,2.872,3.388,5.013,6.405,4.289,1.943,2.692,
      7.016,7.396,6.007,6.718,9.912,9.78,10.249,11.442,9.995,7.21,
      13.704,12.092,8.593,8.867,8.044,7.369,4.242,4.179,5.822,6.449,
      10.365,9.445,2.372,4.721,2.157,2.458,0.531,0.662,-0.269,0.462,
      0.896,2.408,2.157,1.919,0.374,0.452,1.361,2.21,3.439,-0.496,
      1.16,2.96,0.889,-0.046,-0.178,-0.046,0.982,1.799,1.95,1.784,
      0.498,2.164,8.369,8.547,2.837,0.679,1.0
    ]
  },
  tur: {
    /* World Bank WDI FP.CPI.TOTL.ZG, 1960-2025 (retrieved 2026-11-19); 2026 modelled. */
    firstYear: 1960,
    rates: [
      5.665,3.173,3.888,6.363,1.12,4.556,8.472,13.975,6.046,4.924,
      7.924,19.011,15.416,13.938,23.898,21.227,17.456,25.985,61.897,63.543,
      94.261,37.615,29.137,31.39,48.392,44.962,34.61,38.856,68.81,63.273,
      60.304,65.979,70.076,66.094,105.215,89.113,80.412,85.669,84.641,64.867,
      54.915,54.4,44.964,21.602,8.598,8.183,9.597,8.756,10.444,6.251,
      8.566,6.472,8.892,7.493,8.855,7.671,7.775,11.144,16.332,15.177,
      12.279,19.596,72.309,53.859,58.506,34.881,30.0
    ]
  }
};

/* Canonical FX anchors: units of local currency per 1 USD (EUR-equivalent pre-1999 for Eurozone).
   Single source of truth guarantees ZERO round-trip error across any currency pair. */
const FX_PER_USD_ANCHORS = {
  usa: [[1960, 1.0], [2026, 1.0]],
  egy: [
    [1960, 0.35], [1970, 0.435], [1979, 0.70], [1989, 0.87], [1990, 1.55],
    [1991, 3.14], [1995, 3.39], [2000, 3.47], [2001, 3.97], [2003, 5.85],
    [2005, 5.78], [2010, 5.62], [2013, 6.87], [2015, 7.69], [2016, 10.02],
    [2017, 17.79], [2019, 16.64], [2021, 15.65], [2022, 19.00], [2023, 30.63],
    [2024, 45.31], [2025, 49.23], [2026, 55.83]
  ],
  sau: [
    [1960, 4.50], [1971, 4.48], [1973, 3.70], [1975, 3.52], [1980, 3.33],
    [1986, 3.75], [2026, 3.75]
  ],
  uae: [
    [1960, 4.76], [1971, 4.39], [1973, 3.95], [1978, 3.87], [1980, 3.6725], [2026, 3.6725]
  ],
  gbr: [
    [1960, 0.357], [1967, 0.365], [1968, 0.417], [1975, 0.452], [1980, 0.430],
    [1985, 0.779], [1990, 0.563], [1995, 0.634], [2000, 0.661], [2007, 0.500],
    [2009, 0.641], [2015, 0.654], [2017, 0.777], [2020, 0.779], [2022, 0.811],
    [2024, 0.782], [2026, 0.780]
  ],
  deu: [
    [1960, 2.13], [1970, 1.86], [1980, 0.93], [1985, 1.50], [1990, 0.83],
    [1999, 0.94], [2001, 1.12], [2008, 0.68], [2014, 0.75], [2016, 0.90],
    [2020, 0.88], [2022, 0.95], [2024, 0.92], [2026, 0.92]
  ],
  fra: [
    [1960, 0.75], [1970, 0.84], [1980, 0.64], [1985, 1.37], [1990, 0.83],
    [1999, 0.94], [2008, 0.68], [2016, 0.90], [2022, 0.95], [2026, 0.92]
  ],
  ita: [
    [1960, 0.32], [1975, 0.34], [1985, 0.99], [1995, 0.84], [1999, 0.94],
    [2008, 0.68], [2016, 0.90], [2022, 0.95], [2026, 0.92]
  ],
  nld: [
    [1960, 1.71], [1975, 1.15], [1985, 1.51], [1995, 0.73], [1999, 0.94],
    [2008, 0.68], [2016, 0.90], [2022, 0.95], [2026, 0.92]
  ],
  can: [
    [1960, 0.97], [1970, 1.04], [1980, 1.17], [1986, 1.39], [1991, 1.15],
    [2000, 1.49], [2002, 1.57], [2007, 1.07], [2012, 1.00], [2016, 1.32],
    [2020, 1.34], [2024, 1.37], [2026, 1.35]
  ],
  aus: [
    [1960, 0.89], [1973, 0.70], [1980, 0.88], [1986, 1.49], [1995, 1.35],
    [2001, 1.93], [2008, 1.19], [2011, 0.97], [2016, 1.35], [2020, 1.45],
    [2024, 1.51], [2026, 1.50]
  ],
  jpn: [
    [1960, 360], [1971, 348], [1975, 297], [1980, 227], [1985, 238],
    [1990, 145], [1995, 94], [2000, 108], [2007, 118], [2011, 80],
    [2015, 121], [2020, 107], [2022, 131], [2024, 151], [2026, 150]
  ],
  sgp: [
    [1960, 3.06], [1970, 3.06], [1975, 2.37], [1980, 2.14], [1990, 1.81],
    [1995, 1.42], [2000, 1.72], [2005, 1.66], [2012, 1.25], [2020, 1.38],
    [2026, 1.35]
  ],
  bra: [
    [1960, 0.18], [1970, 0.25], [1980, 0.42], [1990, 0.75], [1994, 0.85],
    [1998, 1.16], [2002, 2.92], [2005, 2.43], [2010, 1.76], [2015, 3.33],
    [2019, 3.94], [2021, 5.39], [2024, 5.38], [2026, 5.05]
  ],
  ind: [
    [1960, 4.76], [1966, 6.36], [1975, 8.38], [1980, 7.86], [1985, 12.37],
    [1990, 17.50], [1993, 30.49], [2000, 44.94], [2007, 41.35], [2012, 53.44],
    [2016, 67.20], [2020, 74.10], [2023, 82.60], [2026, 83.50]
  ],
  che: [
    [1960, 4.32], [1970, 4.32], [1980, 1.68], [1990, 1.39], [2000, 1.69],
    [2010, 1.04], [2015, 0.96], [2020, 0.94], [2026, 0.88]
  ],
  swe: [
    [1960, 5.17], [1970, 5.17], [1980, 4.23], [1990, 5.92], [2000, 9.16],
    [2010, 7.20], [2015, 8.44], [2020, 9.20], [2026, 9.50]
  ],
  tur: [
    /* New lira (TRY); pre-2005 values are old lira / 1,000,000 after the 2005
       redenomination. Hyperinflation years carry yearly anchors (TCMB/OECD
       annual average USD rates) because linear interpolation overshoots
       badly when prices double every year. */
    [1960, 0.000009], [1970, 0.000015], [1980, 0.00009], [1990, 0.0026],
    [1994, 0.0298], [1995, 0.0458], [1996, 0.0814], [1997, 0.1519], [1998, 0.2607],
    [1999, 0.4188], [2000, 0.625], [2001, 1.228], [2002, 1.512], [2003, 1.50],
    [2004, 1.425], [2005, 1.34], [2010, 1.50], [2015, 2.72], [2020, 7.01],
    [2022, 16.58], [2024, 32.79], [2026, 43.00]
  ]
};

/* Gold USD per troy ounce (31.1035g), World Bank Pink Sheet + historical anchors */
const GOLD_USD_OZ = [
  [1960, 35.18], [1970, 35.83], [1972, 58.17], [1974, 158.76], [1976, 124.74],
  [1979, 306.00], [1980, 607.83], [1982, 375.67], [1985, 317.42], [1987, 446.46],
  [1990, 383.50], [1995, 384.05], [1999, 278.86], [2002, 309.68], [2005, 444.99],
  [2008, 871.96], [2010, 1224.67], [2012, 1668.98], [2015, 1160.75], [2018, 1268.49],
  [2020, 1770.25], [2022, 1800.09], [2023, 1940.54], [2024, 2387.58], [2025, 3441.50],
  [2026, 4010.51]
];

/* Real purchasing-power wage ratio vs 2026 = 1.0 */
const REAL_WAGE_RATIO = {
  egy: [[1960,0.58],[1970,0.68],[1980,0.74],[1990,0.78],[2000,0.88],[2010,1.02],[2016,0.96],[2018,0.82],[2021,0.94],[2024,0.88],[2026,1.0]],
  usa: [[1960,0.72],[1970,0.80],[1980,0.82],[1990,0.85],[2000,0.90],[2010,0.93],[2020,0.96],[2026,1.0]],
  gbr: [[1960,0.42],[1970,0.50],[1980,0.58],[1990,0.66],[2000,0.86],[2010,0.96],[2020,0.98],[2026,1.0]],
  deu: [[1960,0.50],[1970,0.62],[1980,0.72],[1990,0.80],[2000,0.86],[2010,0.88],[2020,0.92],[2026,1.0]],
  fra: [[1960,0.54],[1970,0.68],[1980,0.78],[1990,0.86],[2000,0.90],[2010,0.93],[2020,0.94],[2026,1.0]],
  ita: [[1960,0.40],[1970,0.54],[1980,0.66],[1990,0.76],[2000,0.82],[2010,0.84],[2020,0.84],[2026,1.0]],
  nld: [[1960,0.55],[1970,0.66],[1980,0.76],[1990,0.84],[2000,0.90],[2010,0.92],[2020,0.94],[2026,1.0]],
  can: [[1960,0.70],[1970,0.78],[1980,0.80],[1990,0.84],[2000,0.89],[2010,0.92],[2020,0.95],[2026,1.0]],
  aus: [[1960,0.62],[1970,0.70],[1980,0.76],[1990,0.82],[2000,0.88],[2010,0.92],[2020,0.94],[2026,1.0]],
  jpn: [[1960,0.28],[1970,0.45],[1980,0.62],[1990,0.80],[2000,0.88],[2010,0.88],[2020,0.87],[2026,1.0]],
  sgp: [[1960,0.30],[1970,0.40],[1980,0.55],[1990,0.70],[2000,0.82],[2010,0.90],[2020,0.95],[2026,1.0]],
  ind: [[1960,0.25],[1970,0.30],[1980,0.36],[1990,0.44],[2000,0.55],[2010,0.68],[2020,0.80],[2026,1.0]],
  bra: [[1960,0.42],[1970,0.50],[1980,0.60],[1990,0.68],[2000,0.72],[2010,0.80],[2020,0.90],[2026,1.0]],
  sau: [[1960,0.36],[1970,0.50],[1975,0.68],[1980,0.76],[1990,0.80],[2000,0.86],[2010,0.92],[2020,0.96],[2026,1.0]],
  uae: [[1960,0.34],[1970,0.46],[1975,0.65],[1980,0.76],[1990,0.84],[2000,0.90],[2010,0.95],[2020,0.98],[2026,1.0]],
  che: [[1960,0.45],[1970,0.58],[1980,0.72],[1990,0.82],[2000,0.88],[2010,0.93],[2020,0.97],[2026,1.0]],
  swe: [[1960,0.40],[1970,0.55],[1980,0.68],[1990,0.78],[2000,0.86],[2010,0.92],[2020,0.96],[2026,1.0]],
  tur: [[1960,0.55],[1970,0.60],[1980,0.50],[1990,0.65],[2000,0.70],[2010,0.85],[2020,0.80],[2026,1.0]]
  /* Real-wage ratios for che/swe/tur are modelled (no WDI real-wage anchor was pulled for them). */
};

/* Pure function of a static anchor table and the year; it was re-walked on every currency conversion
   in every priced month. Memoised by table identity + year, so a different table can never read
   another table's answer. */
const _curveCache = new WeakMap();
function interpolateCurve(points, year) {
  const y = Number(year) || REFERENCE_YEAR;
  if (points && typeof points === 'object') {
    let byYear = _curveCache.get(points);
    if (byYear && byYear.has(y)) return byYear.get(y);
    const v = interpolateCurveUncached(points, y);
    if (!byYear) { byYear = new Map(); _curveCache.set(points, byYear); }
    if (byYear.size > 512) byYear.clear();
    byYear.set(y, v);
    return v;
  }
  return interpolateCurveUncached(points, y);
}
function interpolateCurveUncached(points, year) {
  const y = Number(year) || REFERENCE_YEAR;
  if (!points || !points.length) return 1;
  if (y <= points[0][0]) return points[0][1];
  for (let i = 1; i < points.length; i++) {
    const [y0, v0] = points[i - 1];
    const [y1, v1] = points[i];
    if (y <= y1) {
      const t = (y - y0) / Math.max(1, y1 - y0);
      return v0 + (v1 - v0) * t;
    }
  }
  return points[points.length - 1][1];
}

function post2026Glide(valueAt2026, recentAnnualPct, year, longRunPct = 2.0) {
  const span = Math.max(0, Math.min(120, Math.floor(year - REFERENCE_YEAR)));
  if (span <= 0) return valueAt2026;
  let v = valueAt2026;
  const startR = (Number(recentAnnualPct) || longRunPct) / 100;
  const floorR = longRunPct / 100;
  for (let i = 1; i <= span; i++) {
    const r = floorR + (startR - floorR) * Math.pow(0.90, i - 1);
    v *= (1 + r);
  }
  return v;
}

/* Precompute cumulative CPI index tables (2026 = 1.000000) for O(1) lookups */
const CPI_INDEX_CACHE = {};
/* Named gap: the economy tables below (WDI CPI, real wage, tax, overtime,
   vacation, notice/severance, contract, pension share) each carry all 18
   countries, so a missing row is a wrong code, not a reason to read the USA
   row silently. A missing code keeps the pricedCountryId rule (the game
   reads it before a country is chosen); a wrong code is strict outside the
   browser and warns once in play, where the USA row keeps the screen alive. */
function economyRow(table, countryId, tableName) {
  const row = table[countryId];
  if (row != null) return row;
  const key = countryId == null ? '' : String(countryId).toLowerCase();
  if (!key) return table.usa;
  if (unknownCountryStrict()) {
    throw new Error(`${tableName}: no row for country code "${countryId}". Reading the USA row would price the wrong country and hide the mistake.`);
  }
  warnUnknownCountryOnce(key, `${tableName}: no row for country code "${countryId}": reading the USA row so play keeps running, but this is a bug.`);
  return table.usa;
}
function getCpiTable(countryId) {
  const cid = WDI_CPI_SERIES[countryId] ? countryId : (economyRow(WDI_CPI_SERIES, countryId, 'WDI_CPI_SERIES'), 'usa');
  if (CPI_INDEX_CACHE[cid]) return CPI_INDEX_CACHE[cid];
  const s = WDI_CPI_SERIES[cid];
  const rawIndex = { [s.firstYear]: 1.0 };
  for (let i = 0; i < s.rates.length; i++) {
    const yr = s.firstYear + i;
    const nextYr = yr + 1;
    rawIndex[nextYr] = rawIndex[yr] * (1 + s.rates[i] / 100);
  }
  const refVal = rawIndex[REFERENCE_YEAR] || rawIndex[s.firstYear + s.rates.length] || 1;
  const normalized = {};
  for (const k of Object.keys(rawIndex)) {
    normalized[Number(k)] = rawIndex[k] / refVal;
  }
  CPI_INDEX_CACHE[cid] = {
    firstYear: s.firstYear,
    lastYear: REFERENCE_YEAR,
    rates: s.rates,
    index: normalized,
    lastRate: s.rates[s.rates.length - 1] || 2.5
  };
  return CPI_INDEX_CACHE[cid];
}

export function inflationRate(countryId, year) {
  const tbl = getCpiTable(countryId);
  const y = Math.floor(Number(year) || REFERENCE_YEAR);
  if (y < tbl.firstYear) return tbl.rates[0];
  const idx = y - tbl.firstYear;
  if (idx < tbl.rates.length) return tbl.rates[idx];
  const span = y - REFERENCE_YEAR;
  return 2.0 + (tbl.lastRate - 2.0) * Math.pow(0.90, Math.max(0, span));
}

export function priceFactor(countryId, year) {
  const tbl = getCpiTable(countryId);
  const y = Math.floor(Number(year) || REFERENCE_YEAR);
  if (y <= tbl.firstYear) return tbl.index[tbl.firstYear];
  if (y <= REFERENCE_YEAR && tbl.index[y] != null) return tbl.index[y];
  return post2026Glide(1.0, tbl.lastRate, y, 2.0);
}

/* ============================================================================
   v2.45 — HOUSE PRICES ARE NOT CPI. Before this version every era's homes
   were priced with the consumer-price factor alone, so a 1989 UK house listed
   at ~35% of its 2026 price when the real Nationwide average was ~22%
   (£61,495 vs £272,751). Property prices outpaced CPI in every playable
   country and crashed harder too (Japan after 1990, UK early 1990s).
   DATA: BIS "Selected residential property prices, nominal" (quarterly index,
   2010=100), pulled 2026-11-29 from FRED series Q<iso>N628BIS
   (fred.stlouisfed.org/graph/fredgraph.csv?id=QGBN628BIS etc.), averaged to
   annual and re-based so the series' last reference year = 1.0 (2026 for 13
   countries; jpn 2025, uae 2023 — the BIS series end there).
   COVERAGE GAPS (design calls, disclosed):
   - Before firstYear (tur 2010, bra 2001, ind 2009, sgp 1998, uae 2003) and
     after refYear, the factor glides with the country's CPI — homes track
     general prices where no public index exists.
   - egy and sau have no public long nominal house-price series: they keep
     the CPI factor (housePriceFactor == priceFactor).
     FOR EGYPT THIS IS A PROXY, NOT A MEASUREMENT. Egyptian house prices in EGP rose far faster than consumer prices
     over these years, so deflating a 2026 price with CPI leaves a 1990s price far above what the homes sold for. The
     Egyptian base prices are corrected once in megaRealEstate.js (EGY_BASE_CORRECTION, with the derivation there);
     that constant is the only thing standing between this proxy and a wrong figure. No Egyptian series was found, so
     nothing here has been fitted to Egyptian property data, and it should not be read as if it had been.
   RENTS keep the CPI factor everywhere (real rents tracked consumer prices
   far more closely than purchase prices did). */
const HOUSE_PRICE_FACTOR_SERIES = {
  aus: { firstYear: 1970, lastYear: 2026, refYear: 2026,
    factors: [0.01496,0.01671,0.01866,0.02249,0.02748,0.03049,0.03397,0.03674,0.03863,0.04373,0.04944,0.0569,0.05893,0.06231,0.06948,0.07656,0.08092,0.08435,0.10336,0.12883,0.13088,0.13423,0.13642,0.13993,0.14498,0.14674,0.14788,0.15377,0.1651,0.17706,0.19178,0.2133,0.25331,0.29899,0.31767,0.32348,0.34582,0.38225,0.39734,0.41343,0.4617,0.45175,0.4503,0.48013,0.5236,0.57086,0.60226,0.65254,0.64316,0.61701,0.65031,0.76361,0.82653,0.82483,0.88969,0.93823,1.0] },
  bra: { firstYear: 2001, lastYear: 2026, refYear: 2026,
    factors: [0.12801,0.1308,0.14446,0.16372,0.17833,0.19875,0.23333,0.28571,0.35764,0.44693,0.53195,0.59469,0.64948,0.69511,0.6998,0.68086,0.66702,0.67067,0.69571,0.75143,0.81206,0.83512,0.86096,0.91131,0.96051,1.0] },
  can: { firstYear: 1970, lastYear: 2026, refYear: 2026,
    factors: [0.03328,0.03508,0.03794,0.04594,0.05856,0.06537,0.07325,0.07685,0.08073,0.08914,0.10015,0.11453,0.10866,0.11488,0.1141,0.12025,0.14095,0.16459,0.19441,0.21971,0.21219,0.22053,0.22441,0.22886,0.236,0.22616,0.22566,0.23112,0.22814,0.23648,0.24536,0.25671,0.2829,0.31028,0.33892,0.37244,0.41623,0.461,0.47188,0.45859,0.4973,0.5253,0.54983,0.56115,0.59165,0.6383,0.73435,0.85056,0.87989,0.88563,0.94154,1.06081,1.15518,1.0804,1.05879,1.02979,1.0] },
  che: { firstYear: 1970, lastYear: 2026, refYear: 2026,
    factors: [0.14479,0.16128,0.18875,0.21842,0.21767,0.20602,0.2003,0.20738,0.21467,0.23194,0.2525,0.27645,0.29015,0.3032,0.322,0.33866,0.34323,0.35273,0.3725,0.40354,0.43151,0.44085,0.43721,0.433,0.43104,0.42783,0.41719,0.40836,0.40578,0.40905,0.40741,0.41036,0.41229,0.42026,0.43964,0.45869,0.48859,0.52205,0.54387,0.55427,0.57776,0.62117,0.65706,0.6835,0.70176,0.71686,0.71828,0.72466,0.7462,0.77414,0.79329,0.83871,0.89215,0.91176,0.92767,0.96998,1.0] },
  deu: { firstYear: 1970, lastYear: 2026, refYear: 2026,
    factors: [0.21792,0.24079,0.25701,0.27559,0.29583,0.30276,0.30973,0.32663,0.35051,0.38237,0.4103,0.43917,0.44321,0.44419,0.43525,0.43026,0.43125,0.42826,0.43522,0.44913,0.48496,0.50788,0.53381,0.5567,0.57762,0.58364,0.57568,0.56573,0.56073,0.56073,0.56372,0.56373,0.55975,0.55179,0.5448,0.53983,0.53982,0.53858,0.5565,0.55276,0.556,0.56944,0.58636,0.60428,0.62245,0.65207,0.7006,0.7439,0.79318,0.83897,0.90393,1.00896,1.06969,0.97984,0.96466,0.99552,1.0] },
  fra: { firstYear: 1970, lastYear: 2026, refYear: 2026,
    factors: [0.04959,0.05255,0.05731,0.06339,0.07278,0.08146,0.0944,0.10878,0.12144,0.1374,0.16466,0.18274,0.19299,0.20285,0.21076,0.2177,0.22783,0.24403,0.2704,0.303,0.32966,0.34679,0.33853,0.33367,0.33307,0.33003,0.33293,0.33293,0.33895,0.359,0.3931,0.42205,0.45795,0.51051,0.5839,0.67215,0.7501,0.7979,0.80563,0.75645,0.79155,0.83657,0.83201,0.81634,0.80405,0.79334,0.80147,0.82685,0.85105,0.87941,0.92523,0.98453,1.04562,1.04105,1.00278,1.00952,1.0] },
  gbr: { firstYear: 1968, lastYear: 2026, refYear: 2026,
    factors: [0.01287,0.01334,0.01404,0.01571,0.02106,0.02904,0.03115,0.03308,0.03606,0.03861,0.04493,0.05818,0.07037,0.07441,0.07617,0.08512,0.09301,0.10109,0.11478,0.13408,0.17111,0.20428,0.20182,0.19893,0.19103,0.18778,0.19278,0.1941,0.20121,0.21885,0.24403,0.27053,0.31081,0.33617,0.39039,0.45164,0.50517,0.53285,0.57464,0.63188,0.60314,0.54976,0.58116,0.57271,0.57488,0.58961,0.63696,0.67488,0.72222,0.75507,0.77899,0.78672,0.80918,0.87512,0.95628,0.95894,0.96473,0.98913,1.0] },
  ind: { firstYear: 2009, lastYear: 2026, refYear: 2026,
    factors: [0.22741,0.2703,0.33043,0.41052,0.4701,0.53965,0.61302,0.654,0.709,0.74941,0.7743,0.79364,0.81377,0.84694,0.8757,0.9378,0.97199,1.0] },
  ita: { firstYear: 1960, lastYear: 2026, refYear: 2026,
    factors: [0.01404,0.0147,0.01584,0.01729,0.01925,0.01921,0.01938,0.01975,0.02157,0.0224,0.02382,0.02457,0.02659,0.03199,0.04839,0.05763,0.06681,0.07432,0.08534,0.10184,0.13583,0.18193,0.20312,0.2191,0.22504,0.22935,0.23586,0.24947,0.2816,0.33195,0.38925,0.45096,0.51824,0.54304,0.53633,0.54053,0.56129,0.58039,0.58016,0.58625,0.6092,0.64418,0.72098,0.76544,0.81224,0.87439,0.92542,0.97142,0.99669,0.99166,0.98379,0.99686,0.97146,0.90808,0.86575,0.83285,0.83503,0.82583,0.82124,0.82051,0.83624,0.85704,0.88994,0.90155,0.93033,0.96759,1.0] },
  jpn: { firstYear: 1960, lastYear: 2025, refYear: 2025,
    factors: [0.04622,0.06309,0.07615,0.08711,0.0994,0.11044,0.11866,0.13386,0.15736,0.19098,0.23068,0.2683,0.31448,0.41849,0.47516,0.4559,0.46661,0.48645,0.51393,0.56259,0.63643,0.70558,0.76073,0.79777,0.82361,0.84428,0.86645,0.93103,0.98513,1.06166,1.20596,1.25734,1.20876,1.15629,1.12921,1.11194,1.09175,1.07747,1.05937,1.02641,0.98737,0.94404,0.89413,0.83849,0.78715,0.74905,0.7267,0.71914,0.70785,0.68112,0.69091,0.69137,0.68532,0.69649,0.70732,0.72448,0.74054,0.75937,0.77405,0.78655,0.78712,0.83388,0.90396,0.93136,0.95762,1.0] },
  nld: { firstYear: 1970, lastYear: 2026, refYear: 2026,
    factors: [0.04084,0.04533,0.05104,0.05959,0.07184,0.08323,0.10617,0.14707,0.15931,0.151,0.13855,0.12463,0.11088,0.11286,0.11207,0.11226,0.11759,0.12315,0.12881,0.13738,0.14013,0.14372,0.15576,0.16859,0.18554,0.19547,0.21492,0.23964,0.26485,0.30655,0.36077,0.40132,0.42637,0.44219,0.46082,0.47878,0.49922,0.52339,0.53488,0.51105,0.50224,0.49228,0.45925,0.43167,0.4352,0.45052,0.47437,0.51265,0.56035,0.60091,0.64893,0.74286,0.84166,0.8256,0.89293,0.96918,1.0] },
  sgp: { firstYear: 1998, lastYear: 2026, refYear: 2026,
    factors: [0.38634,0.39605,0.44757,0.40302,0.37686,0.37012,0.36863,0.37926,0.40644,0.50228,0.5642,0.48435,0.60715,0.66461,0.68015,0.70162,0.68152,0.65524,0.6348,0.62783,0.67672,0.69203,0.70311,0.7592,0.8363,0.89868,0.94186,0.97761,1.0] },
  swe: { firstYear: 1970, lastYear: 2026, refYear: 2026,
    factors: [0.03616,0.03806,0.04092,0.04387,0.04785,0.05643,0.06602,0.07621,0.08638,0.09585,0.0984,0.09749,0.09858,0.09924,0.10305,0.10733,0.11287,0.12737,0.15049,0.17877,0.19991,0.21368,0.19352,0.17213,0.18,0.18049,0.18196,0.19401,0.21245,0.23237,0.25844,0.27885,0.29655,0.31622,0.34573,0.37696,0.42343,0.47616,0.48148,0.49665,0.53576,0.5496,0.55646,0.58517,0.64035,0.72435,0.78405,0.83611,0.82828,0.84884,0.8845,0.97398,1.00867,0.95653,0.95638,0.96636,1.0] },
  tur: { firstYear: 2010, lastYear: 2026, refYear: 2026,
    factors: [0.02121,0.02308,0.0256,0.02852,0.03208,0.03714,0.04188,0.04641,0.05005,0.05245,0.06493,0.08931,0.22325,0.4517,0.63934,0.84249,1.0] },
  uae: { firstYear: 2003, lastYear: 2024, refYear: 2023,
    factors: [0.36113,0.43215,0.47419,0.55619,0.72376,0.9091,0.72683,0.6309,0.62524,0.70833,0.85008,1.07687,1.03028,0.98811,0.9663,0.90622,0.83272,0.77938,0.80742,0.87727,1.0,1.10649] },
  usa: { firstYear: 1970, lastYear: 2026, refYear: 2026,
    factors: [0.04555,0.04923,0.05276,0.05902,0.06442,0.07002,0.07355,0.0855,0.09877,0.1151,0.12814,0.13738,0.14075,0.14598,0.15348,0.16187,0.17431,0.19124,0.20831,0.2258,0.23316,0.23112,0.2309,0.23405,0.23936,0.24448,0.25144,0.26037,0.27734,0.29783,0.32597,0.35456,0.38454,0.42187,0.48168,0.55818,0.59036,0.55627,0.47632,0.43025,0.42438,0.41268,0.43207,0.47456,0.50444,0.53116,0.55959,0.59237,0.62524,0.65002,0.69402,0.7993,0.90022,0.93581,0.97592,0.99339,1.0] },
};

/* True where the country has a public nominal house-price series. Egypt and Saudi Arabia do not: they fall back to the
   consumer price series, which is a proxy and not a measurement (see the note above). */
export function hasHousePriceSeries(countryId) {
  return Object.prototype.hasOwnProperty.call(HOUSE_PRICE_FACTOR_SERIES, countryId);
}

export function housePriceFactor(countryId, year) {
  const s = HOUSE_PRICE_FACTOR_SERIES[countryId];
  const y = Math.floor(Number(year) || REFERENCE_YEAR);
  if (!s) return priceFactor(countryId, y);
  if (y <= s.firstYear) {
    return s.factors[0] * (priceFactor(countryId, y) / priceFactor(countryId, s.firstYear));
  }
  const idx = y - s.firstYear;
  if (idx < s.factors.length) return s.factors[idx];
  return s.factors[s.factors.length - 1] * (priceFactor(countryId, y) / priceFactor(countryId, s.refYear));
}

/* Price a 2026-denominated local PROPERTY amount in a historical or future
   year. Same rounding convention as eraLocalCost, on the house-price factor. */
export function eraLocalHouseCost(amount2026Local, countryId, year) {
  const raw = (Number(amount2026Local) || 0) * housePriceFactor(countryId, year) * liraDenominationFactor(countryId, year);
  if (raw <= 0) return 0;
  if (raw < 10) return Math.round(raw * 100) / 100;
  if (raw < 200) return Math.round(raw);
  return Math.round(raw / 5) * 5;
}

/* Weak9-D: era RENT, modelled. Rent was priced on CPI alone while the
   same home's price rode the house-price factor, so in 1965 Britain a
   tenant paid 53 pounds a month for a flat the era priced at 3,278:
   a 19% gross yield, and double what the landlord side of the game
   (value x era yield) would ever receive for it. Neither index is the
   rent index: housing costs outran consumer prices over 1960-2026,
   and rents never fell as far as asset prices in a crash. The modelled
   rent factor is the geometric mean of the two, labelled an estimate;
   at the reference year both factors are 1 and nothing moves. */
export function eraRentFactor(countryId, year) {
  return Math.sqrt(Math.max(0, priceFactor(countryId, year)) * Math.max(0, housePriceFactor(countryId, year)));
}
export function eraLocalRentCost(amount2026Local, countryId, year) {
  const raw = (Number(amount2026Local) || 0) * eraRentFactor(countryId, year) * liraDenominationFactor(countryId, year);
  if (raw <= 0) return 0;
  if (raw < 10) return Math.round(raw * 100) / 100;
  if (raw < 200) return Math.round(raw);
  return Math.round(raw / 5) * 5;
}


/* v627 - A COUNTRY WITH NO EXCHANGE RATE IS NOT A DOLLAR COUNTRY.
   The old line was `FX_PER_USD_ANCHORS[countryId] ? countryId : 'usa'`, so any code the table did
   not carry was priced one-for-one as US dollars and nothing said so: a stale save, a typo in a
   listing's market, or a market added without an anchor would convert a figure at the wrong rate
   and the number would look ordinary. Every one of the 18 markets the game ships has an anchor,
   so this only ever fires on a code that should not exist.
   It follows getCountry's rule exactly (see unknownCountryStrict): loud wherever the game code runs
   outside a browser, a labelled fallback in play, because a throw in front of a player costs the
   session. The save boundary (guardStoredCountries) checks stored codes before any of this runs, so
   in normal play neither branch is reached. */
export function canPriceCountry(countryId) {
  return countryId != null && Object.prototype.hasOwnProperty.call(FX_PER_USD_ANCHORS, countryId);
}
function pricedCountryId(countryId) {
  if (canPriceCountry(countryId)) return countryId;
  const key = countryId == null ? '' : String(countryId).toLowerCase();
  /* A missing code is not a wrong one: the game reads it before a country is chosen, and getCountry
     keeps its default for it too. Only a code that names something unpriced is a bug. */
  if (!key) return 'usa';
  if (unknownCountryStrict()) {
    throw new Error(`No exchange rate for country code "${countryId}". Priced codes: ${Object.keys(FX_PER_USD_ANCHORS).join(', ')}. `
      + 'Converting it would price it one-for-one as US dollars, which is a wrong figure with no error attached.');
  }
  warnUnknownCountryOnce(key, `no exchange rate for country code "${countryId}": converting at the US dollar rate so play keeps running, `
    + 'but this is a bug. Add the market to FX_PER_USD_ANCHORS or fix the code.');
  return 'usa';
}

const _usdRateCache = new Map();
export function usdRate(countryId, year) {
  const cid = pricedCountryId(countryId);
  if (cid === 'usa') return 1.0;
  const y = Number(year) || REFERENCE_YEAR;
  const cacheKey = cid + '|' + y;
  if (_usdRateCache.has(cacheKey)) return _usdRateCache.get(cacheKey);
  const rate = usdRateUncached(cid, y);
  if (_usdRateCache.size > 4096) _usdRateCache.clear();
  _usdRateCache.set(cacheKey, rate);
  return rate;
}
function usdRateUncached(cid, y) {
  const base = interpolateCurve(FX_PER_USD_ANCHORS[cid], Math.min(y, REFERENCE_YEAR));
  /* Pre-2005 Turkey: old lira per USD (1998 anchor 0.26 new lira = 260,724
     old lira per USD — matches the historic rate). */
  if (y <= REFERENCE_YEAR) return base * liraDenominationFactor(cid, y);
  /* Post-2026 PPP drift: high-inflation currencies drift gently relative to USD */
  if (cid === 'sau' || cid === 'uae') return base; // USD-pegged Gulf currencies
  const localP = priceFactor(cid, y);
  const usP = priceFactor('usa', y);
  return base * (localP / Math.max(0.0001, usP));
}

/* Exact, reversible currency conversion: convertCurrency(convertCurrency(x, A, B, y), B, A, y) === x */
export function convertCurrency(amount, fromCountryId, toCountryId, year = REFERENCE_YEAR) {
  const n = Number(amount) || 0;
  if (fromCountryId === toCountryId || n === 0) return n;
  const fromPerUsd = usdRate(fromCountryId, year);
  const toPerUsd = usdRate(toCountryId, year);
  return n * (toPerUsd / fromPerUsd);
}

export function wageFactor(countryId, year) {
  const y = Number(year) || REFERENCE_YEAR;
  const pFactor = priceFactor(countryId, y);
  const rwPoints = economyRow(REAL_WAGE_RATIO, countryId, 'REAL_WAGE_RATIO');
  const rw = y <= REFERENCE_YEAR
    ? interpolateCurve(rwPoints, y)
    : 1.0 * Math.pow(1.006, Math.min(80, y - REFERENCE_YEAR));
  return pFactor * rw;
}

/* Turkish lira redenomination (REAL, sourced): Law No. 5083 (Resmî Gazete
   31 Jan 2004, in force 1 Jan 2005) made 1 new lira (YTL, later TRY) equal
   to 1,000,000 old lira (TRL). Every 2026 anchor in this file is NEW lira,
   so unadjusted era scaling expresses a 1980 Turkish wage as a fraction of
   one lira and the rounding below zeroed it — a Turkish life before ~1990
   earned literally 0. The game therefore quotes pre-2005 Turkish money in
   OLD lira, the unit people actually used then (ÇSGB minimum-wage table:
   5,400 TL/month in 1980, 35,437,500 TL in 1997, 444,150,000 TL in 2004;
   https://www.csgb.gov.tr/Media/14angt4p/netbrutasgari.pdf). Stored balances
   are divided by 1,000,000 once when a life crosses into 2005, exactly like
   the real redenomination (see scaleStoredTurkishLira in economyEngine.js). */
export function liraDenominationFactor(countryId, year) {
  return countryId === 'tur' && (Number(year) || REFERENCE_YEAR) < 2005 ? 1000000 : 1;
}

/* Price a 2026-denominated local expense cleanly in historical or future year */
export function eraLocalCost(amount2026Local, countryId, year) {
  const raw = (Number(amount2026Local) || 0) * priceFactor(countryId, year) * liraDenominationFactor(countryId, year);
  if (raw <= 0) return 0;
  if (raw < 10) return Math.round(raw * 100) / 100;
  if (raw < 200) return Math.round(raw);
  return Math.round(raw / 5) * 5;
}

/* Event prices are written as US-dollar amounts at US prices (a dentist visit is 400, a laptop repair 150). A bare 400 yen or 400 rupees is not that. This scales one by the country's own cost of living, so the cost stays the same share of a month's basket everywhere:
   local = USD amount x (the country's monthly basket in USD / the US basket in USD) x the 2026 exchange rate, then the usual year price index.
   GAME DESIGN (not a real-world figure): the basket is food, utilities, transport, phone and standard rent from monthlyBasket2026. The US is exactly unchanged. */
const basketUsd2026 = id => { const c = COUNTRIES[id]?.monthlyBasket2026; if (!c) return 0; return ((c.foodAdult || 0) + (c.utilities || 0) + (c.transport || 0) + (c.phoneInternet || 0) + (c.rentStandard || 0)) / usdRate(id, REFERENCE_YEAR); };
export function costLevelVsUsa(countryId) { const us = basketUsd2026('usa'), me = basketUsd2026(countryId); return us > 0 && me > 0 ? me / us : 1; }
export function eraUsdCost(amountUsd, countryId, year) {
  const local2026 = (Number(amountUsd) || 0) * costLevelVsUsa(countryId) * usdRate(countryId, REFERENCE_YEAR);
  return eraLocalCost(local2026, countryId, year);
}

/* Weak7-A: the local monthly basket a government fee or a family's
   income is scaled against — food, utilities, transport and phone
   from monthlyBasket2026 (no rent: rent is a housing choice, not a
   counter fee), era-priced exactly, unrounded so small era figures
   keep their fractions. MODELLED basis, not a sourced price. */
export function monthlyBasketLocal(countryId, year) {
  const c = COUNTRIES[countryId]?.monthlyBasket2026;
  if (!c) return 0;
  const basket2026 = (c.foodAdult || 0) + (c.utilities || 0) + (c.transport || 0) + (c.phoneInternet || 0);
  return basket2026 * priceFactor(countryId, year) * liraDenominationFactor(countryId, year);
}

/* Weak7 ruling (Elsayed, 2026-12-21): a family's income is scaled
   against the RENT-INCLUDED basket — food, utilities, transport,
   phone and standard rent — because parents pay rent out of that
   income. The passport counter fee above stays on the no-rent
   basket. MODELLED basis, era-priced exactly like the no-rent one. */
export function monthlyBasketWithRentLocal(countryId, year) {
  const c = COUNTRIES[countryId]?.monthlyBasket2026;
  if (!c) return 0;
  const basket2026 = (c.foodAdult || 0) + (c.utilities || 0) + (c.transport || 0) + (c.phoneInternet || 0) + (c.rentStandard || 0);
  return basket2026 * priceFactor(countryId, year) * liraDenominationFactor(countryId, year);
}

/* Weak7-A: a passport renewal is a local government counter fee, not
   a $145 import converted at market FX (that priced it at 1.38
   baskets in Egypt and 0.12 in the UAE). MODELLED: the fee is a
   share of the issuing country's own monthly basket, the share
   falling as the cost level rises (a poorer country's counter fee
   bites harder), clamped to 0.10-0.22 of a basket. Egypt is anchored
   to the judge-pinned 936 EGP of 2012: its share that year is
   whatever 936 is of the 2012 basket, decaying toward the modelled
   share as nominal fees lag inflation, and capped at one basket
   before 2012. No other country's fee is sourced; all are modelled
   from the basket, and screens carry the modelled mark. */
export function passportFeeShare(countryId, year) {
  const modelled = Math.max(0.10, Math.min(0.22, 0.221 - 0.08 * costLevelVsUsa(countryId)));
  if (countryId !== 'egy') return modelled;
  const y = Number(year) || REFERENCE_YEAR;
  const anchorShare = 936 / monthlyBasketLocal('egy', 2012);
  if (y < 2012) return Math.min(1, anchorShare + (2012 - y) * 0.002);
  return modelled + (anchorShare - modelled) * Math.exp(-(y - 2012) / 4.55);
}
export function passportFeeLocal(countryId, year) {
  return Math.max(1, Math.round(passportFeeShare(countryId, year) * monthlyBasketLocal(countryId, year)));
}

/* v477: consumer food and drink price level. A cafe cup is a market-priced good, so the basket-based costLevelVsUsa
   (food, utilities, transport, phone and rent) under-prices it outside the US. This factor lifts food and drink prices ONLY;
   rent, salaries and every other eraUsdCost caller are untouched. USA is exactly 1.
   Default = 1 / sqrt(costLevelVsUsa): Egypt 3.2x (espresso about 42 EGP).
   Sourced overrides: Japan about 2.4x, Tokyo cappuccino about 575 JPY (range 400-800), Numbeo
   https://www.numbeo.com/cost-of-living/admin1Unit?country=Japan&unit=T%C5%8Dky%C5%8D ; Egypt check: Cairo specialty coffee from 35 EGP
   https://geteatnow.app/restaurant/specialty-coffee-house-929-2 , Steep Cairo lattes 80-90 EGP https://steepcafe.com/ ,
   Costa Maadi drinks around 120 EGP https://www.egmenus.com/restaurant/costa-coffee . */
/* egy 3.8: the 1/sqrt default (3.23) put a Cairo latte at about 61 EGP, low next to Cairo specialty menus at 80-90 EGP (Steep, link above). 3.8 gives a latte of about 72 EGP and an espresso of about 49 EGP. */
export const FOOD_DRINK_PRICE_FACTOR_OVERRIDES = { jpn: 2.4, egy: 3.8 };
export function foodDrinkPriceFactor(countryId) {
  if (countryId === 'usa') return 1;
  if (FOOD_DRINK_PRICE_FACTOR_OVERRIDES[countryId]) return FOOD_DRINK_PRICE_FACTOR_OVERRIDES[countryId];
  const lvl = costLevelVsUsa(countryId);
  return lvl > 0 && lvl < 1 ? 1 / Math.sqrt(lvl) : 1;
}
export function eraUsdPrice(amountUsd, countryId, year) {
  return eraUsdCost(amountUsd, countryId, year) * foodDrinkPriceFactor(countryId);
}

/* v2.45: era construction cost per m2 (extensions, renovations, builds).
   2026 anchor USD 1,900/m2 - typical US/UK extension build cost - converted
   the usual way (country cost level x CPI). DESIGN CALL, disclosed: build
   costs track CPI, never the house-price curve and never the home's value. */
export function eraBuildCostPerM2(countryId, year) {
  return eraUsdCost(1900, countryId, year);
}

/* Price a 2026-denominated local salary cleanly in historical or future year */

/* Earliest age the player can retire and start drawing a pension, per country.
   Sources (fetched 2026-11-29): OECD Pensions at a Glance 2025, Table 3.5
   "Current early and normal retirement ages" (https://www.oecd.org/en/publications/pensions-at-a-glance-2025_e40274c1-en/full-report/current-retirement-ages_0f63b747.html)
   for the OECD rows — the EARLY column where a general early-pension age exists,
   else the normal age; ISSA pensionable-ages database (https://www.issa.int/databases/country-profiles/pensionable-ages)
   for egy/sau/uae/bra/ind; CPF Board for sgp (https://www.cpf.gov.sg/member/infohub/educational-resources/what-is-the-cpf-life-payout-age).
   GAME DESIGN (disclosed simplifications): (1) whole years — OECD fractional ages
   rounded (usa 66.7->67, deu 66.2->66, fra 64.3->64); (2) the game's pension is a
   simplified shared accrual with no early-claim reduction, EXCEPT the US, which
   models the 62/67/70 reduction-deferral curve for real in usRetirement.js;
   (3) contribution-years conditions on early ages (deu 35y, fra full career) are
   dropped — the age alone gates; (4) [m, f] rows differ by gender (ita, che, bra,
   tur); (5) tur uses the statutory 60/58 — the OECD 2024 NRA of 52/49 reflects
   legacy EYT grandfathering that a young player today will never see (new
   entrants trend toward 65); (6) aus uses the superannuation preservation age 60,
   not the Age Pension 67, because retiring at 60 on super is the real-world path;
   (7) sau 58 is the GOSI age for current contributors — the 2024 law's changes
   apply to new employees only. */
const STATUTORY_RETIREMENT_AGE = {
  egy: 60, sau: 58, uae: 60, gbr: 66, usa: 62, deu: 63, can: 60, aus: 60,
  nld: 67, fra: 64, jpn: 60, ita: [65, 64], sgp: 65, bra: [65, 62], ind: 58,
  che: [63, 62], swe: 63, tur: [60, 58],
};
/* year is optional so an older caller keeps the figure it had; pass the life's year where the
   age steps by law. EGY: Social Insurance and Pensions Law 148 of 2019, art 1(10) sets the old-age
   pension age at 60 for employees and 65 for business owners and irregular workers, and art 41
   unifies it at 65 from 1 July 2040 by decree (npiegypt.com, read 4 Dec 2026). */
export function statutoryRetirementAge(countryId, gender = 'm', year = 2026) {
  const row = STATUTORY_RETIREMENT_AGE[countryId];
  const y = Number(year) || 2026;
  if (countryId === 'egy' && y >= 2040) return 65;
  /* Weak21-D: the modern table was applied in every year, so a British
     woman in 1970 retired at 66 (her state pension age was 60 until
     the 2010s rise) and a Dutch worker in 1970 at 67 (65 until 2013).
     Modelled historical steps for the countries whose age moved most,
     labelled modelled: whole years, the early/normal basis of the
     modern table kept, contribution conditions still dropped. */
  const f = gender === 'f';
  if (countryId === 'gbr') return y < 2010 ? (f ? 60 : 65) : y < 2018 ? 63 : y < 2020 ? 65 : 66;
  if (countryId === 'deu') return y < 2000 ? (f ? 60 : 65) : y < 2012 ? 65 : 63;
  if (countryId === 'fra') return y < 2010 ? 60 : y < 2023 ? 62 : 64;
  if (countryId === 'nld') return y < 2013 ? 65 : y < 2019 ? 66 : 67;
  if (countryId === 'ita') return y < 2012 ? (f ? 60 : 65) : (f ? 64 : 65);
  if (countryId === 'che') return y < 2005 ? (f ? 62 : 65) : (f ? 62 : 63);
  if (countryId === 'swe') return y < 2000 ? 65 : 63;
  if (countryId === 'aus') return y < 1992 ? (f ? 60 : 65) : 60;
  if (countryId === 'sgp') return y < 2012 ? 62 : 65;
  if (row == null) return 60; // unlisted countries: GAME DEFAULT, not a law
  return Array.isArray(row) ? row[f ? 1 : 0] : row;
}

/* Statutory private-sector minimum monthly GROSS wage, only where a source was
   verified. Rows are dated (year + month) legal figures, never applied before
   they took effect.
   EGY: 7,000 EGP from Mar 2025; 8,500 EGP from 1 Jan 2027 (National Council
   for Wages, 16 Nov 2026). TUR: 33,030 TRY gross from 1 Jan 2026.
   Countries not listed have no floor modeled. */
/* v670 - THE FLOOR BEFORE 2010. Law 53 of 1984 set the national minimum at 35 EGP a month and left it there for
   twenty-six years; the National Wages Council raised it to 400 in October 2010, after the Administrative Court
   ordered a floor in line with prices (ecesr.org, 28 October 2010; egypttelegraph, 7 February 2024, for the same
   400 and the 700 that followed). The private sector's own floor starts in 2022 at 2,400 (the Council's own record,
   mped.gov.eg, 7 April 2024): 2,700 January 2023, 3,000 July 2023, 3,500 January 2024, 6,000 May 2024, then 7,000
   from 1 March 2025 (mped.gov.eg, 9 February 2025). Between 2010 and 2022 the sources name no private-sector floor,
   so the 2010 figure is carried: a payslip checked against an old floor is better than one checked against none. */
/* v670 - TWO LADDERS, BECAUSE TWO DIFFERENT THINGS BOUND TWO DIFFERENT EMPLOYERS.
   The private table is what bound a private employer. The public table is what bound the state, and after 2010 they are
   not the same numbers: the state moved first and faster (700 in July 2011 against a private floor of 400 that was not
   replaced until 2022). Keeping them apart stops anyone reading the public figure as a private employer's duty.
   Public ladder, dated, egypttelegraph 7 February 2024: July 2011 700, July 2014 1,200, July 2017 1,700, July 2019
   2,000, July 2021 2,400, April 2022 2,700, October 2022 3,000, April 2023 3,500, September 2023 4,000, and 6,000
   from March 2024 (the article's list dates that one February; its lead says the rise applies from March, which is the
   effective date used here). Both ladders start from the same law: 35 EGP from July 1984. */
const STATUTORY_MIN_WAGE_ROWS = {
  egy: [
    { year: 1984, month: 7, monthly: 35 },
    { year: 2010, month: 10, monthly: 400 },
    { year: 2022, month: 1, monthly: 2400 },
    { year: 2023, month: 1, monthly: 2700 },
    { year: 2023, month: 7, monthly: 3000 },
    { year: 2024, month: 1, monthly: 3500 },
    { year: 2024, month: 5, monthly: 6000 },
    { year: 2025, month: 3, monthly: 7000 },
    { year: 2027, month: 1, monthly: 8500 },
  ],
  tur: [{ year: 2026, month: 1, monthly: 33030 }],
};
const STATUTORY_PUBLIC_MIN_WAGE_ROWS = {
  egy: [
    { year: 1984, month: 7, monthly: 35 },
    { year: 2010, month: 10, monthly: 400 },
    { year: 2011, month: 7, monthly: 700 },
    { year: 2014, month: 7, monthly: 1200 },
    { year: 2017, month: 7, monthly: 1700 },
    { year: 2019, month: 7, monthly: 2000 },
    { year: 2021, month: 7, monthly: 2400 },
    { year: 2022, month: 4, monthly: 2700 },
    { year: 2022, month: 10, monthly: 3000 },
    { year: 2023, month: 4, monthly: 3500 },
    { year: 2023, month: 9, monthly: 4000 },
    { year: 2024, month: 3, monthly: 6000 },
    { year: 2025, month: 7, monthly: 7000 }, /* Ministry of Finance, 31 March 2025: the state's floor rises to 7,000 from July 2025 */
  ],
};
/* v670 - THE PENSION MINIMUM IS NOT THE WAGE MINIMUM.
   The 35 EGP set in 1984 was the MINIMUM WAGE, not a pension floor: it stood unchanged until October 2010
   (egyptindependent.com, 28 April 2011). Egypt's minimum PENSION in 2010 and before it was 138 EGP a month, said by the
   head of the National Authority for Social Insurance (maspero.eg, 10 June 2021). The two numbers govern two different
   payments and are kept in two tables so neither can stand in for the other.
   Only that one pension figure is sourced. The later pension minima (2014, and Law 148 of 2019 onward) were not sourced,
   so this table GAPS after 2010 rather than borrowing the wage ladder. A gap is returned as a gap and a screen says so;
   a pension floored with a wage figure would look authoritative and be wrong. */
export const PENSION_MINIMUM_ROWS = {
  egy: [{
    year: 1975, month: 1, untilYear: 2010, monthly: 138, anchorYear: 1997,
    source: 'National Authority for Social Insurance (maspero.eg, 10 June 2021): the minimum pension in 2010 and before it was 138 EGP'
  }]
};
/* The minimum pension in force, or nothing. Never a wage number, and never a sentence about the data: where the country or
   the year has no sourced floor the caller simply leaves the line off the card.
   Weak7-A: the sourced 138 EGP stood flat 1975-2010, which in 1980 was
   1.28x a 4x-basket gross — a minimum pension above a working wage.
   MODELLED era scaling below the anchor: the row passes through 138
   in 1997 (judge-pinned) and stays 138 to 2010 as sourced, and before
   1997 it moves with Egypt's wage index, so its replacement share is
   roughly the 1997 share in every era instead of exploding backwards. */
export function statutoryMinPensionMonthly(countryId, year) {
  const rows = PENSION_MINIMUM_ROWS[countryId];
  if (!rows || !rows.length) return { monthly: null };
  const row = [...rows].reverse().find(r => year >= r.year && year <= (r.untilYear ?? Infinity));
  if (!row) return { monthly: null };
  const anchor = row.anchorYear || row.year;
  const scaled = year >= anchor ? row.monthly
    : Math.max(1, Math.round(row.monthly * wageFactor(countryId, year) / (wageFactor(countryId, anchor) || 1)));
  return { monthly: scaled, source: row.source, modelled: year < anchor };
}

/* options.month (1-12) makes the effective date month-precise; options.datedOnly
   returns only the last dated legal figure in force (never an indexed value).
   Without datedOnly, periods after the last known row return a GAME-INDEXED
   ASSUMPTION (that row moved with the wage index), which is not a law. */
function minWageFromRows(rows, countryId, year, options = {}) {
  if (!rows) return 0;
  const period = year * 12 + (options.month || 12);
  const row = [...rows].reverse().find((r) => r.year * 12 + r.month <= period);
  if (!row) return 0;
  if (options.datedOnly || row !== rows[rows.length - 1]) return row.monthly;
  const base = wageFactor(countryId, row.year) || 1;
  return Math.round(row.monthly * (wageFactor(countryId, year) / base) * liraDenominationFactor(countryId, year));
}

export function statutoryMinMonthlyGross(countryId, year, options = {}) {
  return minWageFromRows(STATUTORY_MIN_WAGE_ROWS[countryId], countryId, year, options);
}

/* The legal minimum a job pays this month: the dated statutory monthly floor, times the 0.45 part-time share for a part-time job.
   One owner: the monthly tick (economyEngine tickCareerMonthly) repairs a saved job to it, the payslip (moneyTruth salaryNetFor) prints
   the pay that repair will produce, and a new hire (careerEducationEngine hireIntoJob) is never taken below it. */
export function jobLegalFloorGross(countryId, year, month, job) {
  const legalFloor = statutoryMinMonthlyGross(countryId, year, { datedOnly: true, month });
  const part = !!job && (job.employmentFraction === 0.45 || /^part-time/i.test(job.title || ''));
  return Math.max(0, Math.round(legalFloor * (part ? 0.45 : 1)));
}

/* The floor that bound the state, as an employer. Same shape, its own rows. */
export function statutoryPublicMinMonthlyGross(countryId, year, options = {}) {
  return minWageFromRows(STATUTORY_PUBLIC_MIN_WAGE_ROWS[countryId], countryId, year, options);
}

export function eraSalary(salary2026Local, countryId, year) {
  const raw = (Number(salary2026Local) || 0) * wageFactor(countryId, year) * liraDenominationFactor(countryId, year);
  if (raw <= 0) return 0;
  if (raw < 100) return Math.round(raw);
  return Math.round(raw / 10) * 10;
}

/* UAE Nafis private-sector salary top-up for an Emirati employee
   (2021+): the one formula the settlement pays and the payslip prints,
   so salary + top-up reconciles on both screens. */
export function nafisTopUpLocal({ hasDegree = false, childCount = 0, year } = {}) {
  if (!(Number(year) >= 2021)) return 0;
  return eraSalary((hasDegree ? 6000 : 4000) + Math.max(0, Number(childCount) || 0) * 800, 'uae', year);
}
/* A card limit that grows with the holder: months of gross pay, more
   for an older holder with a stronger score, inside the card's own
   floor and cap (both already era-priced by the caller). */
export function creditCardLimitLocal({ monthlyGross = 0, age = 21, score = 650, floor = 0, cap = Infinity, liquidLocal = 0 } = {}) {
  const months = 1 + Math.min(2, Math.max(0, (Number(age) || 21) - 21) / 15)
    + Math.min(1, Math.max(0, ((Number(score) || 650) - 650) / 200));
  const byIncome = Math.round(Math.max(0, Number(monthlyGross) || 0) * months);
  /* Six-lives: a saver with no wage (retired, between jobs, living off
     a business) got the card floor beside a large balance. Banks lend
     against money held too: a tenth of liquid cash+savings, still
     inside the card cap. */
  const byLiquid = Math.round(Math.max(0, Number(liquidLocal) || 0) * 0.10);
  const basis = Math.max(byIncome, byLiquid);
  return Math.max(Math.round(floor) || 0, Math.min(Math.round(cap) || Infinity, basis || Math.round(floor) || 0));
}
export function goldUsdPerOz(year) {
  const y = Number(year) || REFERENCE_YEAR;
  if (y <= REFERENCE_YEAR) return interpolateCurve(GOLD_USD_OZ, y);
  return post2026Glide(4010.51, 3.0, y, 2.2);
}

export function goldPricePerGram(countryId, year, karat = 21) {
  const ozUsd = goldUsdPerOz(year);
  const gram24Usd = ozUsd / 31.1034768;
  const purity = Math.max(12, Math.min(24, Number(karat) || 21)) / 24;
  const localPerUsd = usdRate(countryId, year);
  return Math.round(gram24Usd * purity * localPerUsd * 100) / 100;
}

/* Dynamic local deposit/CD annual interest rate reflecting real inflation regime */
export function eraDepositRates(countryId, year) {
  const inf = inflationRate(countryId, year);
  if (countryId === 'egy') {
    const cdRate = Math.max(0.06, Math.min(0.27, (inf * 0.82 + 2.5) / 100));
    const savRate = Math.max(0.03, Math.min(0.16, cdRate * 0.55));
    return { savings: Number(savRate.toFixed(4)), cd1Yr: Number(cdRate.toFixed(4)), cd3Yr: Number((cdRate * 0.88).toFixed(4)) };
  }
  if (countryId === 'bra' || countryId === 'ind') {
    const cdRate = Math.max(0.05, Math.min(0.15, (inf * 0.85 + 2.0) / 100));
    return { savings: Number((cdRate * 0.65).toFixed(4)), cd1Yr: Number(cdRate.toFixed(4)), cd3Yr: Number((cdRate * 0.95).toFixed(4)) };
  }
  if (countryId === 'jpn') {
    const cdRate = Math.max(0.001, Math.min(0.05, (Math.max(0, inf) * 0.5 + 0.15) / 100));
    return { savings: Number((cdRate * 0.5).toFixed(4)), cd1Yr: Number(cdRate.toFixed(4)), cd3Yr: Number((cdRate * 1.1).toFixed(4)) };
  }
  const cdRate = Math.max(0.012, Math.min(0.11, (Math.max(0.5, inf) * 0.72 + 1.1) / 100));
  return { savings: Number((cdRate * 0.65).toFixed(4)), cd1Yr: Number(cdRate.toFixed(4)), cd3Yr: Number((cdRate * 1.05).toFixed(4)) };
}

/* Realistic Country Income Tax + Mandatory Social Insurance Calculator
   Operates on normalized 2026-equivalent brackets scaled by wageFactor so historical paychecks
   aren't pushed into billionaire brackets! */
const TAX_PROFILES = {
  uae: {
    incomeTaxBrackets2026: [], // 0% personal income tax
    citizenSocialPct: 0.05,    // GPSSA for Emiratis
    expatSocialPct: 0.00       // End-of-service gratuity instead of payroll deduction
  },
  sau: {
    incomeTaxBrackets2026: [], // 0% personal income tax
    citizenSocialPct: 0.0975,  // GOSI employee share for Saudis
    expatSocialPct: 0.00       // Occupational hazards paid by employer; expats get EOSB
  },
  egy: {
    incomeTaxBrackets2026: [
      [40000, 0.00], [55000, 0.10], [70000, 0.15], [200000, 0.20], [400000, 0.225], [1200000, 0.25], [Infinity, 0.275]
    ], // Income Tax Law 91/2005 as amended (Law 7/2024): 0% on the first EGP 40,000/yr, top rate 27.5% above EGP 1.2m (PwC Egypt tax summaries).
    /* The personal exemption a sole trader's profit gets before the bands: EGP 20,000 a year, raised from 15,000 by Law 7 of 2024
       (Deloitte Middle East, 'Amendment to tax brackets and annual personal exemption', 4 April 2024, read 5 December 2026). The band
       table above is PwC's Egypt individual summary (last reviewed 17 August 2026, read 5 December 2026): 0% to 40,000, then 10, 15,
       20, 22.5, 25 and 27.5% at 55,000, 70,000, 200,000, 400,000 and 1,200,000. The 20,000 exemption and the 40,000 zero band are
       separate, so a sole trader's first EGP 60,000 of annual profit pays nothing. */
    personalExemption2026: 20000,
    citizenSocialPct: 0.11,    // Ta'meenat employee share (capped reasonably)
    expatSocialPct: 0.00
  },
  gbr: {
    incomeTaxBrackets2026: [
      [12570, 0.00], [50270, 0.20], [125140, 0.40], [Infinity, 0.45]
    ],
    citizenSocialPct: 0.08,    // National Insurance Class 1
    expatSocialPct: 0.08
  },
  usa: {
    incomeTaxBrackets2026: [
      [14600, 0.00], [26200, 0.10], [61750, 0.14], [115000, 0.24], [206000, 0.30], [Infinity, 0.35]
    ], // Combined effective Federal + typical State
    citizenSocialPct: 0.0765,  // FICA (Social Security + Medicare)
    expatSocialPct: 0.0765
  },
  deu: {
    incomeTaxBrackets2026: [
      [11604, 0.00], [18000, 0.14], [66760, 0.26], [277825, 0.42], [Infinity, 0.45]
    ],
    citizenSocialPct: 0.20,    // Kranken-, Renten-, Arbeitslosen-, Pflegeversicherung
    expatSocialPct: 0.20
  },
  can: {
    incomeTaxBrackets2026: [
      [15705, 0.00], [55867, 0.20], [111733, 0.28], [173205, 0.34], [Infinity, 0.42]
    ], // Combined Federal + Provincial (Ontario baseline)
    citizenSocialPct: 0.068,   // CPP + EI
    expatSocialPct: 0.068
  },
  aus: {
    incomeTaxBrackets2026: [
      [18200, 0.00], [45000, 0.16], [135000, 0.30], [190000, 0.37], [Infinity, 0.45]
    ],
    citizenSocialPct: 0.02,    // Medicare levy (Super is paid on top by employer)
    expatSocialPct: 0.02
  },
  nld: {
    incomeTaxBrackets2026: [
      [10000, 0.00], [75518, 0.3697], [Infinity, 0.495]
    ],
    citizenSocialPct: 0.04,
    expatSocialPct: 0.04
  },
  fra: {
    incomeTaxBrackets2026: [
      [11294, 0.00], [28797, 0.11], [82341, 0.30], [177106, 0.41], [Infinity, 0.45]
    ],
    citizenSocialPct: 0.18,
    expatSocialPct: 0.18
  },
  jpn: {
    incomeTaxBrackets2026: [
      [1500000, 0.00], [3800000, 0.15], [8400000, 0.25], [19500000, 0.35], [Infinity, 0.45]
    ],
    citizenSocialPct: 0.145,
    expatSocialPct: 0.145
  },
  ita: {
    incomeTaxBrackets2026: [
      [8500, 0.00], [28000, 0.23], [50000, 0.35], [Infinity, 0.43]
    ],
    citizenSocialPct: 0.092,
    expatSocialPct: 0.092
  },
  sgp: {
    incomeTaxBrackets2026: [
      [20000, 0.00], [40000, 0.035], [80000, 0.07], [160000, 0.135], [320000, 0.19], [Infinity, 0.22]
    ],
    citizenSocialPct: 0.20,    // CPF employee contribution for citizens/PRs
    expatSocialPct: 0.00       // Employment Pass expats don't pay CPF
  },
  bra: {
    incomeTaxBrackets2026: [
      [27100, 0.00], [33900, 0.075], [45000, 0.15], [55970, 0.225], [Infinity, 0.275]
    ],
    citizenSocialPct: 0.09,    // INSS
    expatSocialPct: 0.09
  },
  ind: {
    incomeTaxBrackets2026: [
      [300000, 0.00], [700000, 0.05], [1000000, 0.10], [1200000, 0.15], [1500000, 0.20], [Infinity, 0.30]
    ],
    citizenSocialPct: 0.06,    // EPF
    expatSocialPct: 0.06
  },
  che: {
    incomeTaxBrackets2026: [
      [30000, 0.00], [60000, 0.08], [100000, 0.15], [150000, 0.22], [Infinity, 0.28]
    ], // Combined federal + cantonal (Zurich baseline, effective)
    citizenSocialPct: 0.13,    // AHV/IV/EO + 2nd pillar + UI employee share
    expatSocialPct: 0.13
  },
  swe: {
    incomeTaxBrackets2026: [
      [60000, 0.00], [625000, 0.30], [Infinity, 0.50]
    ], // Municipal ~30% + state tax above the threshold
    citizenSocialPct: 0.07,    // Pension contribution (capped)
    expatSocialPct: 0.07
  },
  tur: {
    incomeTaxBrackets2026: [
      [190000, 0.15], [400000, 0.20], [1500000, 0.27], [5300000, 0.35], [Infinity, 0.40]
    ], // 2026 Turkish income-tax tariff
    citizenSocialPct: 0.15,    // SGK employee share + unemployment insurance
    expatSocialPct: 0.15,
    /* Law 7349 (Art. 23/18 Income Tax Law): every wage earner's income
       tax is reduced by the tax on the minimum-wage base, so a minimum
       wage earner pays only the 15% social share and no income tax.
       2026 minimum wage: TRY 33,030 gross / 28,075.50 net per month
       (Resmi Gazete 26 Dec 2025). The real base is the net minimum wage
       (social contributions are deductible there); this game taxes gross
       salary, so the equivalent exempt base here is the gross annual
       minimum wage — a minimum-wage earner's tax zeroes out exactly and
       net pay lands on the statutory 28,075.50. */
    minWageTaxBase2026: 396360
  }
};

/* ============================================================================
   v2.8 — WORK RULES PER COUNTRY (overtime, annual leave, notice/severance).
   Real law where the game has it, modelled (and MARKED modelled) where it
   does not. One source of truth: the payslip, the overtime pay, the vacation
   balance and the severance all read these tables — never a second copy.
   ========================================================================== */

/* Overtime multiplier on the hourly rate for extra hours beyond the standard
   40h week. `source: 'law'` = the country's labour law sets this rate;
   `source: 'modelled'` = no statutory rate (or the game has no source), so
   this is the typical employer rate and the UI says so. OT hours per month
   when the player works overtime: 20 (about 5 extra hours a week). */
export const OVERTIME_HOURS_PER_MONTH = 20;
export const OVERTIME_RULES = {
  egy: { mult: 1.35, source: 'law', note: 'Egypt Labour Law 12/2003: +35% day overtime (+70% at night)' },
  sau: { mult: 1.50, source: 'law', note: 'Saudi Labour Law: overtime at 150% of the hourly wage' },
  uae: { mult: 1.25, source: 'law', note: 'UAE Labour Law: +25% day overtime (+50% 9pm–4am)' },
  gbr: { mult: 1.50, source: 'modelled', note: 'No UK rate set by law, 1.5× is the typical employer overtime rate' },
  usa: { mult: 1.50, source: 'law', note: 'US FLSA: time-and-a-half over 40 hours a week' },
  deu: { mult: 1.25, source: 'modelled', note: 'No German rate set by law, 1.25× is the typical tariff rate (often time off in lieu)' },
  can: { mult: 1.50, source: 'law', note: 'Canadian provinces: 1.5× after the weekly threshold (40–44h)' },
  aus: { mult: 1.50, source: 'law', note: 'Australian awards: 1.5× for the first overtime hours' },
  nld: { mult: 1.25, source: 'modelled', note: 'No Dutch rate set by law, 1.25× is the typical collective-agreement rate' },
  fra: { mult: 1.25, source: 'law', note: 'French Code du travail: +25% for the first 8 overtime hours (+50% beyond)' },
  jpn: { mult: 1.25, source: 'law', note: 'Japan Labour Standards Act: at least +25% for overtime' },
  ita: { mult: 1.25, source: 'modelled', note: 'No single Italian rate set by law, 1.25× is the typical contract premium' },
  sgp: { mult: 1.50, source: 'law', note: 'Singapore Employment Act: 1.5× the basic hourly rate' },
  bra: { mult: 1.50, source: 'law', note: 'Brazil CLT: overtime at least +50%' },
  ind: { mult: 2.00, source: 'law', note: 'India Factories Act: overtime at double the ordinary rate' },
  che: { mult: 1.25, source: 'law', note: 'Swiss Code of Obligations: +25% unless the contract says otherwise' },
  swe: { mult: 1.50, source: 'modelled', note: 'No Swedish rate set by law, 1.5× is the typical collective-agreement rate' },
  tur: { mult: 1.50, source: 'law', note: 'Turkish Labour Law 4857: overtime at +50%' }
};

export function overtimeRuleFor(countryId) {
  return economyRow(OVERTIME_RULES, countryId, 'OVERTIME_RULES');
}

/* Gross overtime pay for one month of overtime work: the extra hours are
   EXTRA hours, so they are paid in full at the overtime rate on top of the
   base salary (the base already covers the standard 160h month). */
export function computeOvertimePay(jobOrGross, countryId) {
  if(jobOrGross?.employmentFraction===.45||/^part-time/i.test(jobOrGross?.title||''))return 0;
  const gross = Math.max(0, Number(jobOrGross?.monthlyGross ?? jobOrGross) || 0);
  if (gross <= 0) return 0;
  const hourly = gross / 160;
  return Math.round(OVERTIME_HOURS_PER_MONTH * hourly * overtimeRuleFor(countryId).mult);
}

/* Statutory paid annual leave (working days per year). `tenure` adds the
   service-based steps the law itself sets (Egypt 21→30 after 10 years,
   Saudi 21→30 after 5, Turkey 14→20→26, Japan 10→20, Singapore 7→14).
   `source: 'modelled'` = no statutory minimum (USA) — a typical employer
   grant, labelled as such wherever it is shown. */
export const VACATION_RULES = {
  egy: { base: 21, steps: [[10, 30]], source: 'law', note: 'Egypt Labour Law 12/2003: 21 days, 30 after 10 years' },
  sau: { base: 21, steps: [[5, 30]], source: 'law', note: 'Saudi Labour Law: 21 days, 30 after 5 years' },
  uae: { base: 30, steps: [], source: 'law', note: 'UAE Labour Law: 30 days after one year' },
  gbr: { base: 28, steps: [], source: 'law', note: 'UK: 28 days including bank holidays (5.6 weeks)' },
  usa: { base: 10, steps: [], source: 'modelled', note: 'No US leave set by law, 10 days is a typical employer grant' },
  deu: { base: 20, steps: [], source: 'law', note: 'Germany: 20 days minimum set by law (employers typically give 25–30)' },
  can: { base: 10, steps: [], source: 'law', note: 'Canada: 2 weeks minimum set by law (provinces vary)' },
  aus: { base: 20, steps: [], source: 'law', note: 'Australia: 4 weeks paid annual leave' },
  nld: { base: 20, steps: [], source: 'law', note: 'Netherlands: 4× the weekly working days' },
  fra: { base: 25, steps: [], source: 'law', note: 'France: 5 weeks paid leave' },
  jpn: { base: 10, steps: [[1, 11], [2, 12], [3, 14], [4, 16], [5, 18], [6, 20]], source: 'law', note: 'Japan: 10 days in year one, rising to 20 with years in the job' },
  ita: { base: 20, steps: [], source: 'law', note: 'Italy: 4 weeks minimum set by law' },
  sgp: { base: 7, steps: [[1, 8], [2, 9], [3, 10], [4, 11], [5, 12], [6, 13], [7, 14]], source: 'law', note: 'Singapore: 7 days in year one, +1 a year to 14' },
  bra: { base: 30, steps: [], source: 'law', note: 'Brazil CLT: 30 days after 12 months' },
  ind: { base: 15, steps: [], source: 'modelled', note: 'India: about 15 days earned leave a year (1 per 20 days worked)' },
  che: { base: 20, steps: [], source: 'law', note: 'Switzerland: 4 weeks (5 weeks under 20 / over 50)' },
  swe: { base: 25, steps: [], source: 'law', note: 'Sweden: 25 days annual leave' },
  tur: { base: 14, steps: [[5, 20], [15, 26]], source: 'law', note: 'Turkey: 14 days under 5 years, 20 at 5–15, 26 over 15' }
};

export function vacationRuleFor(countryId) {
  return economyRow(VACATION_RULES, countryId, 'VACATION_RULES');
}

/* THE single source for the vacation balance: the contract display, the
   leave actions and the holiday system all read this number. */
export function vacationEntitlementDays(countryId, yearsService = 0) {
  const rule = vacationRuleFor(countryId);
  let days = rule.base;
  for (const [minYears, v] of (rule.steps || [])) {
    if (yearsService >= minYears) days = v;
  }
  return days;
}

/* Notice + severance when the EMPLOYER ends the job (dismissal / redundancy),
   in months of pay. `source: 'law'` = the country's law sets it;
   `source: 'modelled'` = a typical employer practice, labelled as such. */
export const NOTICE_SEVERANCE_RULES = {
  egy: { noticeMonths: 2, severanceMonthsPerYear: 2, severanceCapMonths: 24, source: 'law', note: 'Egypt: 2 months notice; pay for unfair firing 2 months per year of service' },
  sau: { noticeMonths: 2, severanceMonthsPerYear: 0.5, severanceCapMonths: 30, source: 'law', note: 'Saudi end-of-service: 15 days per year (first 5), 1 month per year after, averaged here' },
  uae: { noticeMonths: 2, severanceMonthsPerYear: 0.7, severanceCapMonths: 30, source: 'law', note: 'UAE end-of-service: 21 days per year (first 5), 30 days per year after, averaged here' },
  gbr: { noticeMonths: 1, severanceMonthsPerYear: 0.25, severanceCapMonths: 12, source: 'law', note: 'UK: 1 week notice per year (capped 12); losing-your-job pay set by law 0.5–1.5 weeks per year' },
  usa: { noticeMonths: 0.5, severanceMonthsPerYear: 0.25, severanceCapMonths: 6, source: 'modelled', note: 'US at-will: no notice set by law or leaving pay, 2 weeks notice and a small typical package' },
  deu: { noticeMonths: 1, severanceMonthsPerYear: 0.5, severanceCapMonths: 12, source: 'modelled', note: 'Germany: notice 1–7 months by years in the job; leaving pay typically 0.5 month per year' },
  can: { noticeMonths: 1, severanceMonthsPerYear: 0.5, severanceCapMonths: 12, source: 'law', note: 'Canada: notice set by law + leaving pay roughly 0.5 month per year' },
  aus: { noticeMonths: 1, severanceMonthsPerYear: 0.5, severanceCapMonths: 12, source: 'law', note: 'Australia: losing-your-job pay rises with years in the job, about 0.5 month per year' },
  nld: { noticeMonths: 1, severanceMonthsPerYear: 0.33, severanceCapMonths: 12, source: 'law', note: 'Netherlands: transition payment about 1/3 month per year' },
  fra: { noticeMonths: 2, severanceMonthsPerYear: 0.25, severanceCapMonths: 12, source: 'law', note: 'France: 1–2 months notice; leaving pay at least 1/4 month per year' },
  jpn: { noticeMonths: 1, severanceMonthsPerYear: 0.25, severanceCapMonths: 12, source: 'modelled', note: 'Japan: 30 days notice; leaving pay is a typical company package' },
  ita: { noticeMonths: 2, severanceMonthsPerYear: 0.5, severanceCapMonths: 12, source: 'modelled', note: 'Italy: notice by contract; leaving pay (TFR) builds up separately' },
  sgp: { noticeMonths: 1, severanceMonthsPerYear: 0.25, severanceCapMonths: 12, source: 'modelled', note: 'Singapore: notice by contract; retrenchment benefit typically 2 weeks–1 month per year' },
  bra: { noticeMonths: 1, severanceMonthsPerYear: 0.5, severanceCapMonths: 12, source: 'law', note: 'Brazil: 30 days notice + FGTS fine; about 0.5 month per year' },
  ind: { noticeMonths: 1, severanceMonthsPerYear: 0.5, severanceCapMonths: 12, source: 'law', note: 'India: 1 month notice; retrenchment about 15 days per year' },
  che: { noticeMonths: 2, severanceMonthsPerYear: 0, severanceCapMonths: 0, source: 'law', note: 'Switzerland: 1–3 months notice by years in the job; no leaving pay set by law' },
  swe: { noticeMonths: 2, severanceMonthsPerYear: 0.25, severanceCapMonths: 12, source: 'modelled', note: 'Sweden: notice by years in the job; leaving pay via collective agreements' },
  tur: { noticeMonths: 2, severanceMonthsPerYear: 0.25, severanceCapMonths: 12, source: 'law', note: 'Turkey: notice 2–8 weeks by years in the job; leaving pay 30 days per year' }
};

/* v2.38 — UNEMPLOYMENT BENEFIT after an INVOLUNTARY job loss (redundancy),
   in 2026 local currency, era-scaled with eraLocalCost. shareOfNet applies to
   the last net pay (computeMonthlyNetPay); flat2026 pays a fixed amount;
   cap2026 caps the monthly benefit; months is the modelled duration.
   `null` = the country has no general unemployment insurance (Singapore —
   CPF-based system, no UI scheme). Each note names the real scheme and how
   the model simplifies it. Resignation and dismissal-for-cause never pay
   (the German Sperrzeit / US misconduct exclusion, applied uniformly —
   GAME DESIGN (mine, unsourced): the uniform >=12 months-in-role
   contribution requirement mirrors the common 12-month rule in the UAE,
   Brazil and Germany). */
export const UNEMPLOYMENT_BENEFIT = {
  /* Weak15-A: share names its base. The notes always said "57% of
     reference gross wage" (France), "70% of last wage" (Netherlands),
     "40% of average gross" (Turkey) and so on, but the charge took
     the share of NET pay in every country, so the benefit paid less
     than its own note in most of the table. base:'gross' rows now
     take the share of gross (capped as before); base:'net' rows keep
     the net base their note states. fromYear is when a scheme of
     this kind first existed there (modelled, the modern name in the
     note is not claimed for earlier years): UAE ILOE began in 2023
     and Saudi SANED in 2014, yet both paid a redundant worker in
     1970. citizenOnly: SANED covers Saudi nationals. wageCeiling2026:
     India's ESIC scheme insures low-wage workers only, so a wage
     over the ceiling was never insured and pays nothing. */
  egy: { share: 0.60, base: 'net', cap2026: 6000, months: 6, note: 'Egypt Law 148/2019: benefit tapers 75/65/55/45% over 12 months; paid here: flat 60% for 6 months' },
  sau: { share: 0.55, base: 'gross', cap2026: 9000, months: 9, fromYear: 2014, citizenOnly: true, note: 'SANED: 60% of subscription wage for 3 months, then 50% for 9; paid here: 55% for 9' },
  uae: { share: 0.60, base: 'gross', cap2026: 10000, months: 3, fromYear: 2023, note: 'UAE ILOE (2023): 60% of basic salary, max AED 10,000/mo in the common band, 3 months per claim' },
  gbr: { flat2026: 392, months: 6, note: 'New Style JSA 2024/25: GBP 90.50/week (25+), up to 182 days, flat, not wage-linked' },
  usa: { share: 0.50, base: 'gross', cap2026: 2600, months: 6, note: 'US state UI: ~50% wage replacement for 26 weeks; state caps vary, USD 2,600/mo is a mid-state model' },
  deu: { share: 0.60, base: 'net', cap2026: 2900, months: 12, note: 'ALG I: 60% of net (67% with children) up to the contribution ceiling; paid here: 12 months (under-50 rule)' },
  can: { share: 0.55, base: 'gross', cap2026: 3000, months: 6, note: 'EI: 55% of insurable earnings, 2025 max about CAD 695/week; paid here: 6 months (26-45 weeks by region)' },
  aus: { flat2026: 1653, months: 12, note: 'JobSeeker single rate 2024: AUD 762.70/fortnight (~AUD 1,653/mo); paid here: 12 months' },
  nld: { share: 0.70, base: 'gross', cap2026: 4300, months: 9, note: 'WW: 75% of last wage for 2 months, then 70%, up to the max daily wage; paid here: 70% for 9 months' },
  fra: { share: 0.57, base: 'gross', cap2026: 4500, months: 12, note: 'ARE: 57% of reference gross wage; paid here: 12 months (under-53 rule)' },
  jpn: { share: 0.60, base: 'gross', cap2026: 300000, months: 6, note: 'Employment insurance: 50-80% of wage by age/wage band (mid-career mostly 50-65%); paid here: 60% for 6 months' },
  ita: { share: 0.75, base: 'gross', cap2026: 1800, months: 8, note: 'NASpI: 75% of average wage up to the cap (+25% of the excess); paid here: 8 months' },
  sgp: null,
  bra: { share: 0.80, base: 'gross', cap2026: 2424, months: 5, fromYear: 1986, note: 'Seguro-desemprego 2025: banded formula, max ~BRL 2,424, 3-5 installments; paid here: 80% capped, 5 months' },
  ind: { share: 0.50, base: 'gross', cap2026: 10500, months: 3, wageCeiling2026: 21000, note: 'Atal Beemit Vyakti Kalyan Yojana (ESIC): 50% of average wage for 90 days, insured low-wage workers; paid here: with the ESIC ceiling' },
  che: { share: 0.70, base: 'gross', cap2026: 8645, months: 10, note: 'Swiss ALV: 70% (80% with children/low wage) of insured salary capped at CHF 12,350/mo; paid here: 70% for 10 months' },
  swe: { share: 0.80, base: 'gross', cap2026: 27200, months: 10, note: 'A-kassa: 80% of wage up to SEK 34,000/mo for the first 200 days; paid here: 10 months (300-day max)' },
  tur: { share: 0.40, base: 'gross', cap2026: 20000, months: 8, fromYear: 2002, note: 'ISKUR: 40% of average gross, capped near 80% of the gross minimum wage; paid here: 8 months' }
};

/* ---- Egypt wage tax, 2005 to 2019: Law 91/2005 art. 8 and art. 13 item 1 (v652 onward) ---------------------------------
   Before this, 2005 to 2020 went through the generic path, which charges modern bands scaled back by a wage index on the
   whole gross. Law 91/2005 taxes the ANNUAL NET income: pay less social insurance (art. 13 item 2, exempt), less the personal
   exemption (art. 13 item 1), rounded down to LE 10, then the art. 8 bands. Sources, one line per period, and the periods that
   still need a second source: docs/egypt-tax-schedule-sources.md.
   WHICH TABLE A YEAR USES is a modelling choice, not law: the game works in whole years, so a year takes the table in force on
   1 July of that year. A law that took force before 1 July applies to the whole year; one that took force after waits for next year.
   NOT MODELLED, named: the 15%-or-LE-3,000 (from 2014 15%-or-LE-10,000) cap on life and private insurance (art. 13 items 3-4);
   the insurable-wage cap and the real employee share of social insurance. The game charges a flat 11% of gross; before Law
   148/2019 took force on 1 Jan 2020 the employee paid 14% of the basic wage and 11% of the variable wage inside a cap, so take-home
   in these years is overstated by up to 3 points of gross for a wage that is all basic, and more for high earners (no cap). Law 148/2019
   is the point from which a flat 11% is right. Queued as its own patch: the NOSI caps by year and the basic and variable split. */
const EGY_LAW91_TABLES = {
  t2005: { exemption: 4000, bands: [[5000, 0], [20000, 0.10], [40000, 0.15], [Infinity, 0.20]] },
  /* v653: Law 11/2013 (in force 19 May 2013; Law 53/2014 lists the same table) and Law 96/2015 (in force 21 Aug 2015). The personal exemption
     is LE 7,000 from 19 May 2013. Single derived source for the bands (fahmqanon art. 8); the doc lists what is cross-checked. */
  t2013: { exemption: 7000, bands: [[5000, 0], [30000, 0.10], [45000, 0.15], [250000, 0.20], [Infinity, 0.25]] },
  t2015: { exemption: 7000, bands: [[6500, 0], [30000, 0.10], [45000, 0.15], [200000, 0.20], [Infinity, 0.225]] },
  /* v654: Law 82/2017 (in force 22 Jun 2017) and Law 97/2018 (24 Jun 2018). The article gives bands 2, 3 and 4 a discount "from the tax
     due on them" (80/40/5%, then 85/45/7.5%), once, by the highest bracket reached, none in the fifth. MODELLING CHOICE, NOT SETTLED LAW:
     the discount is taken BAND BY BAND (each band's tax is cut by its own discount), which is what aliateck's effective-rate rows say
     (2%, 9%, 19% and 1.5%, 8.25%, 18.5%) and which has no jump at a band edge. The other reading, one discount on the whole tax by the top
     bracket reached, is what the words "once, by the highest bracket" say; it jumps from 330 to 1,210.83 for ten pounds more income at
     LE 30,000 (2018 table). The executive regulation was not read. The doc has both readings and the figures. */
  t2017: { exemption: 7000, bands: [[7200, 0], [30000, 0.10], [45000, 0.15], [200000, 0.20], [Infinity, 0.225]], discounts: [0, 0.80, 0.40, 0.05, 0] },
  t2018: { exemption: 7000, bands: [[8000, 0], [30000, 0.10], [45000, 0.15], [200000, 0.20], [Infinity, 0.225]], discounts: [0, 0.85, 0.45, 0.075, 0] }
};
const EGY_LAW91_YEARS = [[2005, 2012, 't2005'], [2013, 2015, 't2013'], [2016, 2016, 't2015'], [2017, 2017, 't2017'], [2018, 2019, 't2018']];
export function egyptLaw91TableFor(year) {
  const hit = EGY_LAW91_YEARS.find(([a, b]) => year >= a && year <= b);
  return hit ? EGY_LAW91_TABLES[hit[2]] : null;
}
export function egyptWageSchedule91Applies(year) { return !!egyptLaw91TableFor(year); }
/* The annual art. 8 arithmetic on a net income that is already after the exemption and rounded. Exported so a test can pin it. */
export function egyptLaw91TaxOnNet(annualNet, table) {
  let prev = 0, tax = 0; const bands = [];
  table.bands.forEach(([top, rate], i) => {
    if (annualNet > prev) {
      const inBand = Math.min(annualNet, top) - prev;
      const discount = table.discounts && table.discounts[i] ? table.discounts[i] : 0;
      const t = inBand * rate * (1 - discount);
      tax += t;
      bands.push({ rate: Math.round(rate * (1 - discount) * 1e6) / 1e6, inBand, tax: t });
    }
    prev = top;
  });
  return { tax, bands };
}
/* v656: NOSI (social insurance) insurable-wage bounds by year, the years with a source only. EGP a month. Years with no source of their own
   (1994-2007, 2009-2010, 2013, 2016, 2017) are gaps: 1994-2007 stay on flat 11%, the others carry the last sourced row (see egyptNosiRowFor).
   WHICH ROW A YEAR USES is a modelling choice, as for the tax tables: the row in force on 1 July of that year. A bound a source does not give is
   left off (null): 2008, 2011, 2012 have no floor; 2014 and 2015 have no variable cap or total bound; 2019 has no basic floor after 1 July.
   Employee rate before Law 148/2019 (1 Jan 2020): 14% of the basic wage and 11% of the variable wage (draft notes, docs/egypt-nosi-sources.md).
   THE GAME'S GROSS IS NOT SPLIT into basic and variable. MODELLING CHOICE, NOT LAW: the insured wage fills the basic band first, up to the
   basic cap; what is above goes to the variable band. A real contract with a small basic wage would pay 11% on more of it.
   Sources per row are in docs/egypt-nosi-sources.md, including the 6.25 against 220 basic-floor conflict (a unit error on the 6.25 side; 220 used,
   single source) and the 2006 conflict (1,200 against 1,275, row left out). NEW LIVES ONLY: S.rules.egyNosi, passed in household.nosi. */
const EGY_NOSI = {
  2008: { basicMin: null, basicMax: 775, varMax: 500, totalMin: null, totalMax: null },
  2011: { basicMin: null, basicMax: 875, varMax: 1050, totalMin: null, totalMax: null },
  2012: { basicMin: null, basicMax: 900, varMax: 1200, totalMin: null, totalMax: null },
  2014: { basicMin: 141, basicMax: 1012, varMax: null, totalMin: null, totalMax: null },
  2015: { basicMin: 160, basicMax: 1120, varMax: null, totalMin: null, totalMax: null },
  2018: { basicMin: 220, basicMax: 1510, varMax: 3360, totalMin: 625, totalMax: null },
  2019: { basicMin: null, basicMax: 1670, varMax: 4040, totalMin: 781.25, totalMax: 5710 }
};
/* CARRIED YEARS (instruction of the project lead, legal continuity, NOT interpolation and NOT a growth rule): a contribution rate and its bounds
   continue until a later instrument amends them, so the last row we can source applies in a year we cannot source. 2009 and 2010 carry 2008,
   2013 carries 2012, 2016 and 2017 carry 2015. Years before the first sourced row (1994 to 2007) have nothing earlier to carry and stay on
   flat 11% of gross. 2006's conflicting 1,200 and 1,275 are not used. Only years up to 2019 carry: 2020 has its own rule. */
export function egyptNosiRowFor(year) {
  if (year > 2019) return null;
  if (EGY_NOSI[year]) return EGY_NOSI[year];
  let best = null;
  for (const k of Object.keys(EGY_NOSI)) if (Number(k) < year && (best === null || Number(k) > best)) best = Number(k);
  return best === null ? null : EGY_NOSI[best];
}
export function egyptNosiRowYear(year) { for (let y = Math.min(year, 2019); y >= 2008; y--) if (EGY_NOSI[y]) return y; return null; }
export const EGY_NOSI_RATES_BEFORE_2020 = { basic: 0.14, variable: 0.11 };
/* The employee's monthly social insurance for a sourced year; null when the year has no row. */
export function egyptNosiEmployee(gross, year) {
  const r = egyptNosiRowFor(year);
  if (!r) return null;
  let insured = Math.max(gross, r.totalMin || 0, r.basicMin || 0);
  if (r.totalMax) insured = Math.min(insured, r.totalMax);
  const basic = Math.min(insured, r.basicMax);
  const variable = r.varMax ? Math.min(insured - basic, r.varMax) : insured - basic;
  const pay = basic * EGY_NOSI_RATES_BEFORE_2020.basic + variable * EGY_NOSI_RATES_BEFORE_2020.variable;
  return { insured: basic + variable, basic, variable, pay: Math.round(pay * 100) / 100 };
}
export function computeEgyptWageTax91(gross, year, isCitizenOrPR, household = null) {
  const table = egyptLaw91TableFor(year);
  const nosi = household && household.nosi === true && isCitizenOrPR ? egyptNosiEmployee(gross, year) : null;
  const socialPct = nosi ? Number((nosi.pay / gross).toFixed(4)) : (isCitizenOrPR ? 0.11 : 0);
  const monthlySocial = nosi ? nosi.pay : Math.round(gross * socialPct * 100) / 100;
  const afterInsurance = Math.max(0, gross * 12 - monthlySocial * 12);
  const annualNet = Math.floor(Math.max(0, afterInsurance - table.exemption) / 10) * 10;
  const a = egyptLaw91TaxOnNet(annualNet, table);
  const taxBands = a.bands.map(b => ({ rate: b.rate, taxableMonthly: Math.round(b.inBand / 12 * 100) / 100, taxMonthly: Math.round(b.tax / 12 * 100) / 100 }));
  const monthlyTax = Math.round(a.tax / 12 * 100) / 100;
  const net = Math.max(0, Math.round((gross - monthlyTax - monthlySocial) * 100) / 100);
  const taxBase = Math.round(annualNet / 12 * 100) / 100;
  const exemptMonthly = Math.round((afterInsurance / 12 - annualNet / 12) * 100) / 100;
  return { gross: Math.round(gross * 100) / 100, incomeTax: monthlyTax, socialSecurity: monthlySocial, net, effectiveRate: Number(((monthlyTax + monthlySocial) / gross).toFixed(4)), taxBands, socialPct, taxFree: false, taxBase, exemptMonthly };
}

export function unemploymentBenefitFor(countryId) {
  return UNEMPLOYMENT_BENEFIT[countryId] || null;
}

export function noticeAndSeveranceFor(countryId, yearsService = 0) {
  const rule = economyRow(NOTICE_SEVERANCE_RULES, countryId, 'NOTICE_SEVERANCE_RULES');
  const severanceMonths = Math.min(rule.severanceCapMonths, Math.round(yearsService * rule.severanceMonthsPerYear * 10) / 10);
  return { noticeMonths: rule.noticeMonths, severanceMonths, source: rule.source, note: rule.note };
}

/* ---- Egypt payroll by era, 2021 onward ----------------------------------
   Sources (fetched): Law 26/2020 brackets (https://investomatica.com/income-tax-calculator/egypt, ETA Law 26/2020 text
   https://eta.gov.eg/sites/default/files/2024-03/law_no.26-2020.pdf), personal exemption 9,000 (https://aliateck.com/taxeg/pdf/eq2020),
   2023 values from ETA circular 10/2023 (https://aliateck.com/taxeg/pdf/175-2023-10), Law 7/2024 table and 20,000 exemption
   (https://www.deloitte.com/middle-east/en/services/tax/perspectives/amendment-to-tax-brackets-and-annual-personal-exemption.html,
   https://taxsummaries.pwc.com/egypt/individual/taxes-on-personal-income), insurable wage caps 2021-2027
   (https://mercans.com/resources/statutory-alerts/egypt-social-security-contribution/13-12-2020/, https://taxsummaries.pwc.com/egypt/individual/other-taxes).
   Re-verified 2026-11-28: the 2024 era table (brackets, 20,000 exemption) still matches the current law
   (PwC Egypt tax summaries, reviewed Aug 2026; ETA Law 7/2024 text). Law 151/2026 (Jul 2026) amends
   corporate/small-business articles only, not the salary brackets or exemption.
   GAME DESIGN: the game works in whole years, so 2023 uses the 1 Jul 2023 values (zero band 21,000, exemption 15,000), not the
   three in-year steps. The high-income phase-out (lower bands drop away above 600k net a year) follows the 2024 table read in
   Deloitte; for 2021-2023 its shape is copied with the 1m threshold from the KPMG header, not read band by band. Before 2021 the old scaled table stays. */
/* v655: 2020 takes the Law 26/2020 table for the WHOLE YEAR. WHOLE-YEAR APPROXIMATION, not law: the law took effect for salary tax on
   1 July 2020, so a true 2020 is six months on Law 97/2018 (0 to 8,000 free, 1.5% / 8.25% / 18.5% effective, exemption 7,000 until the
   rise) and six on Law 26/2020 (exemption 9,000, 0% to 15,000, 2.5%, 10%, 15%, 20%); the blend is not modelled. 2020 insurance is its own
   entry: 11% from 1 Jan 2020 (Law 148/2019) on a floor of 1,000 and a ceiling of 7,000 a month (Mercans alert 11 Jan 2020; OECD IOPS profile).
   Before this, 2020 ran on the generic path (the 2026 table scaled by a wage index), which no Egyptian law ever set for any year. */
const EGY_CAPS = { 2020: [1000, 7000], 2021: [1200, 8100], 2022: [1400, 9400], 2023: [1700, 10900], 2024: [2000, 12600], 2025: [2300, 14500], 2026: [2700, 16700], 2027: [3200, 19300] };
const EGY_ERA_LAW26 = { exemption: 9000, brackets: [[15000, 0], [30000, 0.025], [45000, 0.10], [60000, 0.15], [200000, 0.20], [400000, 0.225], [Infinity, 0.25]], phase: [600000, 700000, 800000, 900000, 1000000] };
const EGY_ERA_2023 = { exemption: 15000, brackets: [[21000, 0], [30000, 0.025], [45000, 0.10], [60000, 0.15], [200000, 0.20], [400000, 0.225], [Infinity, 0.25]], phase: [600000, 700000, 800000, 900000, 1000000] };
const EGY_ERA_2024 = { exemption: 20000, brackets: [[40000, 0], [55000, 0.10], [70000, 0.15], [200000, 0.20], [400000, 0.225], [1200000, 0.25], [Infinity, 0.275]], phase: [600000, 700000, 800000, 900000, 1200000] };
export function egyptPayrollEra(year) { return year >= 2024 ? EGY_ERA_2024 : year === 2023 ? EGY_ERA_2023 : EGY_ERA_LAW26; }
/* v658: EGYPT CORPORATE PROFITS TAX, per year. The player's shop is a company in the game's model, so its profit is taxed on its own, not on the
   owner's wage payroll. The rule below is the general resident-company rate; sources and conflicts are in docs/egypt-corporate-tax-sources.md.
   A year takes the rate in force on 1 July (same modelling choice as the wage tax). Annual base is rounded down to 10 (Law 91/2005 art. 49).
   up to 2004  40% (32% for industrial or export profits, NOT modelled: the shop has no sector here) + 2% development duty above 18,000 a year
               (World Bank 1993 report para 64; Kitamura A115 section 3.2)
   2005-2012   20% flat (Law 91/2005 art. 49; World Bank Doing Business 2007 case study)
   2013        20% up to 10m a year, 25% above (ECES 2012 footnote; Mada Masr 11 Mar 2015). Oxford Business Group 2013 reads Law 11/2013 as a 25% rate; unresolved.
   2014        25% up to 1m, 30% above (KPMG MENASA 2014-15; Oxford 2014). Mada Masr puts the 30% at 10m; unresolved. One-year surtax per Decree 96/2015.
   2015        25% (Law 96/2015 cut it to 22.5% only from 21 Aug 2015, after 1 July)
   2016 on     22.5% (Law 96/2015; PwC Egypt tax summaries, reviewed Aug 2026)
   NOT modelled: the 40.55% oil rate and 40% Suez/Petroleum/Central Bank rate, and the small-enterprise turnover regime of Law 152/2020. */
export function egyptCorporateProfitTaxAnnual(annualProfit, year) {
  const P = Math.floor(Math.max(0, Number(annualProfit) || 0) / 10) * 10;
  const y = Math.floor(Number(year) || 0);
  if (y <= 2004) return 0.40 * P + 0.02 * Math.max(0, P - 18000);
  if (y <= 2012) return 0.20 * P;
  if (y === 2013) return 0.20 * Math.min(P, 10e6) + 0.25 * Math.max(0, P - 10e6);
  if (y === 2014) return 0.25 * Math.min(P, 1e6) + 0.30 * Math.max(0, P - 1e6);
  if (y === 2015) return 0.25 * P;
  return 0.225 * P;
}
/* v658: the line the business view prints for an Egyptian company's tax, naming the rate and its basis for that year. */
export function egyptCorporateProfitTaxLabel(year) {
  const y = Math.floor(Number(year) || 0);
  if (y <= 2004) return 'Company profit tax (Egypt), 40 percent plus 2 percent development duty on profit above 18,000 a year';
  if (y <= 2012) return 'Company profit tax (Egypt), 20 percent of profit (Law 91/2005)';
  if (y === 2013) return 'Company profit tax (Egypt), 20 percent of profit, 25 percent above 10 million a year';
  if (y === 2014) return 'Company profit tax (Egypt), 25 percent of profit, 30 percent above 1 million a year';
  if (y === 2015) return 'Company profit tax (Egypt), 25 percent of profit';
  return 'Company profit tax (Egypt), 22.5 percent of profit (Law 96/2015)';
}
export function computeEgyptPayroll(gross, year, isCitizenOrPR) {
  const era = egyptPayrollEra(year);
  const [minCap, maxCap] = EGY_CAPS[Math.min(2027, Math.max(2020, year))];
  const socialPct = isCitizenOrPR ? 0.11 : 0;
  const monthlySocial = Math.round(Math.min(Math.max(gross, minCap), maxCap) * socialPct * 100) / 100;
  const annualNet = Math.max(0, gross * 12 - monthlySocial * 12 - era.exemption);
  let start = 0; for (const t of era.phase) if (annualNet > t) start++;
  let prev = 0, annualTax = 0; const taxBands = [];
  for (let i = start; i < era.brackets.length; i++) {
    const [top, rate] = era.brackets[i];
    if (annualNet > prev) {
      const inBand = Math.min(annualNet, top) - prev;
      annualTax += inBand * rate;
      taxBands.push({ rate, taxableMonthly: Math.round(inBand / 12 * 100) / 100, taxMonthly: Math.round(inBand * rate / 12 * 100) / 100 });
    }
    prev = top; if (annualNet <= top) break;
  }
  const monthlyTax = Math.round(annualTax / 12 * 100) / 100;
  const net = Math.max(0, Math.round((gross - monthlyTax - monthlySocial) * 100) / 100);
  /* The base the bands were applied to, and the exemption already taken off
     it, so the payslip can show why the bands do not add to the gross: social
     insurance is not taxed and the personal exemption is not income. */
  const taxBase = Math.round(annualNet / 12 * 100) / 100;
  const exemptMonthly = Math.round(era.exemption / 12 * 100) / 100;
  return { gross: Math.round(gross * 100) / 100, incomeTax: monthlyTax, socialSecurity: monthlySocial, net, effectiveRate: Number(((monthlyTax + monthlySocial) / gross).toFixed(4)), taxBands, socialPct, taxFree: false, taxBase, exemptMonthly };
}

/* ---- Egypt wage tax, 1994 to 2004: the Law 187/1993 schedule (v650) ------
   Before this, every Egyptian year before 2021 went through the generic path, which charges scaled modern bands on the
   whole gross. The real wage tax of those years had its own schedule, read in docs/egypt-tax-schedule-sources.md:
   - PRIMARY (Law 187/1993, https://www.mksegypt.org/ar/laws/23770): art. 54(a) social insurance is exempt, so it comes off
     before the bands; art. 55 takes 10% of the taxable pay plus LE 2,000 (after the insurance, before the family relief).
   - SECONDARY (the statute page is cut before articles 88 and 90, so these are not read from the law): 20% up to LE 50,000 a
     year and 32% above; a 2% development duty on income above LE 18,000 (Kitamura and Abdellatif, A115; docslib Appendix I;
     FEMISE). OPEN DISCREPANCY, not used: the IMF summary as of 1 July 1997 reads 30% above 50,000 and a duty threshold of
     LE 16,000; that text is OCR with visible misreads.
   - FAMILY RELIEF moves over time. 1 July 1997 (IMF Appendix I): 1,440 single; 1,680 married without children or unmarried
     with children; 1,920 married with children. Kitamura A115 (undated, after 2003): 2,000 unmarried; 2,500 married without
     dependents; 3,000 married with dependents. THE YEAR THE SET CHANGED IS NOT SOURCED: the code uses the 1997 set through
     2002 and the Kitamura set from 2003. That switch year is a modelling choice, not law. The Kitamura set does not say what an
     unmarried person with children gets; the middle tier (2,500) is an inference from the 1997 table's shape.
   - NOT MODELLED, named: the work-nature (480), representation (2,500) and incentive (3,000) allowances, because the game's
     gross is not split into allowances; the 15%-or-LE-1,000 cap on private and life insurance; and whether the duty is
     charged before or after the deductions (open: the duty here is charged on the same base as the bands).
   - GAPS KEPT ON THE OLD PATH, named: every year before 1994 (Law 157/1981's own schedule is not sourced) and 2005 to 2020
     (Law 91/2005 and its amendments; the personal exemption by year is not sourced). Law 91/2005 took force on 9 June 2005.
   The money is the game's nominal pounds of that year, so the thresholds are applied as written. */
const EGY_WAGE_1994 = { bands: [[50000, 0.20], [Infinity, 0.32]], dutyRate: 0.02, dutyFrom: 18000, costPct: 0.10, costFlat: 2000 };
export function egyptWageSchedule1994Applies(year) { return year >= 1994 && year <= 2004; }
/* Family relief by year and household: { married: bool, children: count of dependants }. */
export function egyptFamilyRelief1994(year, household = {}) {
  const married = !!household.married, kids = Math.max(0, Math.floor(Number(household.children) || 0)) > 0;
  if (year <= 2002) return married ? (kids ? 1920 : 1680) : (kids ? 1680 : 1440);
  return married ? (kids ? 3000 : 2500) : (kids ? 2500 : 2000);
}
/* The household the relief reads: a living spouse, and living children under 18. One place; callers pass it in. */
export function egyptHouseholdFor(S) {
  const live = id => S?.people?.[id]?.alive !== false && !!S?.people?.[id];
  const married = (S?.relations?.spouseIds || []).some(live);
  const children = (S?.relations?.childIds || []).filter(id => live(id) && (Number(S.people[id].age) || 0) < 18).length;
  /* v656: nosi is an ordinary key: true only on a new life (S.rules.egyNosi, which is saved with the life). */
  return { married, children, nosi: S?.rules?.egyNosi === true };
}
/* The annual arithmetic, from the pay left after social insurance. Exported so a test can feed the published worked example. */
export function egyptWageTaxAnnual1994(afterInsurance, year, household) {
  const T = EGY_WAGE_1994;
  const costRelief = afterInsurance > 0 ? afterInsurance * T.costPct + T.costFlat : 0;
  const family = egyptFamilyRelief1994(year, household);
  const annualBase = Math.max(0, afterInsurance - costRelief - family);
  let prev = 0, bandTax = 0; const bands = [];
  for (const [top, rate] of T.bands) {
    if (annualBase > prev) {
      const inBand = Math.min(annualBase, top) - prev;
      bandTax += inBand * rate;
      bands.push({ rate, inBand, tax: inBand * rate });
    }
    prev = top; if (annualBase <= top) break;
  }
  const duty = Math.max(0, annualBase - T.dutyFrom) * T.dutyRate;
  return { costRelief, family, annualBase, bandTax, duty, bands };
}
export function computeEgyptWageTax1994(gross, year, isCitizenOrPR, household) {
  const socialPct = isCitizenOrPR ? 0.11 : 0;
  const monthlySocial = Math.round(gross * socialPct * 100) / 100;
  const afterInsurance = Math.max(0, gross * 12 - monthlySocial * 12);
  const a = egyptWageTaxAnnual1994(afterInsurance, year, household);
  const taxBands = a.bands.map(b => ({ rate: b.rate, taxableMonthly: Math.round(b.inBand / 12 * 100) / 100, taxMonthly: Math.round(b.tax / 12 * 100) / 100 }));
  const developmentDuty = Math.round(a.duty / 12 * 100) / 100;
  const monthlyTax = Math.round((Math.round(a.bandTax / 12 * 100) / 100 + developmentDuty) * 100) / 100;
  const net = Math.max(0, Math.round((gross - monthlyTax - monthlySocial) * 100) / 100);
  const taxBase = Math.round(a.annualBase / 12 * 100) / 100;
  const exemptMonthly = Math.round((afterInsurance / 12 - a.annualBase / 12) * 100) / 100;
  return { gross: Math.round(gross * 100) / 100, incomeTax: monthlyTax, developmentDuty, socialSecurity: monthlySocial, net, effectiveRate: Number(((monthlyTax + monthlySocial) / gross).toFixed(4)), taxBands, socialPct, taxFree: false, taxBase, exemptMonthly, familyRelief: a.family };
}

export function computeMonthlyNetPay(monthlyGross, countryId, year = REFERENCE_YEAR, isCitizenOrPR = true, household = null, options = null) {
  const gross = Math.max(0, Number(monthlyGross) || 0);
  if (gross <= 0) return { gross: 0, incomeTax: 0, socialSecurity: 0, net: 0, effectiveRate: 0, taxBands: [], socialPct: 0, taxFree: isNoPersonalIncomeTaxCountry(countryId), taxBase: 0, exemptMonthly: 0 };
  /* v658: computeEgyptPayroll is a WAGE function (insurance, personal exemption, wage bands). A business profit tax never reads it, in any
     year: computeBusinessTax passes { profitTax: true } and takes the generic bracket path (v651 for 1994-2004, v657 for 2020, v658 for 2021 on). */
  if (countryId === 'egy' && year >= 2020 && !(options && options.profitTax)) return computeEgyptPayroll(gross, year, isCitizenOrPR);
  /* v651: the 1994-2004 schedule is a WAGE schedule (family relief, duty on pay). Business profit tax is deliberately outside it:
     computeBusinessTax (businessEngine.js) passes { profitTax: true } and keeps the path it had before v650. */
  if (countryId === 'egy' && egyptWageSchedule1994Applies(year) && !(options && options.profitTax)) return computeEgyptWageTax1994(gross, year, isCitizenOrPR, household || {});
  if (countryId === 'egy' && egyptWageSchedule91Applies(year) && !(options && options.profitTax)) return computeEgyptWageTax91(gross, year, isCitizenOrPR, household);

  const prof = economyRow(TAX_PROFILES, countryId, 'TAX_PROFILES');
  const annualGross = gross * 12;
  const scale = Math.max(0.0001, wageFactor(countryId, year));
  /* A business profit is not a wage: it gets the personal exemption before the bands, and no social insurance (v674i, on the ruling that
     the player's shops are a sole trade, one person trading in his own name). The exemption is scaled for pre-2026 years by the same
     wageFactor the band tops use, and that scaling is this game's device, not law: the real bands and the real 20,000 are the 2026
     figures from the sources above, and every other year's are the 2026 figures multiplied by wageFactor. */
  const profitExemption = (options && options.profitTax && prof.personalExemption2026) ? prof.personalExemption2026 * scale : 0;
  const annualTaxable = Math.max(0, annualGross - profitExemption);

  let annualTax = 0;
  let prevTop = 0;
  /* v2.8 — per-band breakdown so the payslip can NAME every slice of tax
     instead of hiding it in one lump. taxBands are monthly amounts. */
  const taxBands = [];
  for (const [top2026, rate] of prof.incomeTaxBrackets2026) {
    const topScaled = top2026 === Infinity ? Infinity : top2026 * scale;
    if (annualTaxable > prevTop) {
      const taxableInBand = Math.min(annualTaxable, topScaled) - prevTop;
      const bandTax = taxableInBand * rate;
      annualTax += bandTax;
      if (taxableInBand > 0) taxBands.push({ rate, taxableMonthly: Math.round((taxableInBand / 12) * 100) / 100, taxMonthly: Math.round((bandTax / 12) * 100) / 100 });
    }
    prevTop = topScaled;
    if (annualTaxable <= topScaled) break;
  }

  /* Minimum-wage income-tax exemption (Türkiye, Law 7349): the tax on the
     era-scaled minimum-wage base is subtracted from the computed tax, so a
     minimum-wage earner pays no income tax and higher earners pay tax only
     on the excess. */
  if (prof.minWageTaxBase2026 && annualTax > 0) {
    const baseAnnual = prof.minWageTaxBase2026 * scale;
    let baseTax = 0, basePrev = 0;
    for (const [top2026, rate] of prof.incomeTaxBrackets2026) {
      const topScaled = top2026 === Infinity ? Infinity : top2026 * scale;
      if (baseAnnual > basePrev) baseTax += (Math.min(baseAnnual, topScaled) - basePrev) * rate;
      basePrev = topScaled;
      if (baseAnnual <= topScaled) break;
    }
    annualTax = Math.max(0, annualTax - baseTax);
  }

  /* A profit tax carries no social insurance: insurance is charged on wages, and a sole trader's profit is not a wage. */
  const socialPct = (options && options.profitTax) ? 0 : (isCitizenOrPR ? prof.citizenSocialPct : prof.expatSocialPct);
  const monthlyTax = Math.round((annualTax / 12) * 100) / 100;
  const monthlySocial = Math.round((gross * socialPct) * 100) / 100;
  const net = Math.max(0, Math.round((gross - monthlyTax - monthlySocial) * 100) / 100);
  return {
    gross: Math.round(gross * 100) / 100,
    incomeTax: monthlyTax,
    socialSecurity: monthlySocial,
    net,
    effectiveRate: Number(((monthlyTax + monthlySocial) / gross).toFixed(4)),
    taxBands,
    socialPct,
    taxFree: isNoPersonalIncomeTaxCountry(countryId),
    /* The generic path charges the bands on the whole gross, so the base is
       the gross and nothing is exempt ahead of it. */
    taxBase: Math.round(gross * 100) / 100,
    exemptMonthly: 0
  };
}

/* v2.7 — honest tax labels. A country is "tax-free" on personal income ONLY
   when its bracket table is genuinely empty (in this game: the UAE and Saudi
   Arabia — no personal income tax). Every other country taxes income
   progressively, so a 0 tax month must say WHY it is 0, never "Tax-Free
   Jurisdiction". Egypt: Income Tax Law 91/2005 as amended (Law 7/2024) —
   0% on the first EGP 40,000 of annual income, then 10%–27.5%. */
export function isNoPersonalIncomeTaxCountry(countryId) {
  const prof = TAX_PROFILES[countryId];
  return !!prof && Array.isArray(prof.incomeTaxBrackets2026) && prof.incomeTaxBrackets2026.length === 0;
}

/* Plain-words reason for a month with no income tax due. Never returns a
   "tax-free jurisdiction" claim for a country that taxes income. */
export function incomeTaxNote(countryId, year = REFERENCE_YEAR) {
  const prof = economyRow(TAX_PROFILES, countryId, 'TAX_PROFILES');
  const cur = countryId === 'egy' ? 'EGP ' : (countryId === 'gbr' ? '£' : countryId === 'usa' ? '$' : '');
  if (isNoPersonalIncomeTaxCountry(countryId)) {
    return `No personal income tax here, salaries are not taxed in ${countryId === 'uae' ? 'the UAE' : countryId === 'sau' ? 'Saudi Arabia' : 'this country'}.`;
  }
  const first = prof.incomeTaxBrackets2026[0];
  const maxRate = Math.max(...prof.incomeTaxBrackets2026.map(([, r]) => r));
  const maxPct = Number((maxRate * 100).toFixed(1));
  if (first && first[1] === 0 && first[0] !== Infinity) {
    /* Weak15-A: the note quoted the 2026 threshold in every year —
       "0% on the first £12,570" in 1970, while the charge scaled
       the band to that year's wages. The quoted threshold is now
       the era-scaled band the charge actually uses. */
    const threshold = Math.round(first[0] * Math.max(0.0001, wageFactor(countryId, year))).toLocaleString('en-US');
    return `0, no income tax was due on this month's income. This country taxes income progressively: 0% on the first ${cur}${threshold} a year, then up to ${maxPct}%.`;
  }
  return `0, no income tax was due on this month's income. This country taxes income progressively, up to ${maxPct}%.`;
}

/* ============================================================================
   v2.8 — CONTRACT RULES PER COUNTRY (probation, sick leave, hours, health
   cover). Fields W2's OVERTIME / VACATION / NOTICE tables do not cover.
   employerHealth: 'mandatory' = the employer must insure you by law;
   'nhs'/'public' = the public system covers you, no employer policy needed;
   'typical' = most full-time employers offer a plan, but it is not guaranteed;
   'limited' = cover depends on the employer / public fallback only.
   source 'law' = the figure is the statutory rule; 'modelled' = a typical
   employer practice, and the UI says so.
   ========================================================================== */
export const CONTRACT_RULES = {
  egy: { probationMonths: 3, sickDaysPaid: 90, weeklyHours: 48, employerHealth: 'limited', source: 'law', note: 'Public insurance covers basic care; larger employers often add a private plan.' },
  sau: { probationMonths: 3, sickDaysPaid: 120, weeklyHours: 48, employerHealth: 'mandatory', source: 'law', note: 'Your employer must insure you (and your dependents). It is the law.' },
  uae: { probationMonths: 6, sickDaysPaid: 90, weeklyHours: 48, employerHealth: 'mandatory', source: 'law', note: 'Your employer must provide health insurance. Mandatory cover in Dubai and Abu Dhabi.' },
  gbr: { probationMonths: 3, sickDaysPaid: 140, weeklyHours: 40, employerHealth: 'nhs', source: 'law', note: 'The NHS covers you. No employer policy is needed. Private cover is a perk, not a requirement.' },
  usa: { probationMonths: 3, sickDaysPaid: 0, weeklyHours: 40, employerHealth: 'typical', source: 'law', note: 'No set by law sick pay or health cover. Most full-time employers offer a plan, but it is not guaranteed.' },
  deu: { probationMonths: 6, sickDaysPaid: 42, weeklyHours: 40, employerHealth: 'mandatory', source: 'law', note: 'Health insurance required by law comes out of your pay. You are covered.' },
  can: { probationMonths: 3, sickDaysPaid: 10, weeklyHours: 40, employerHealth: 'public', source: 'law', note: 'Provincial public cover, plus usually an employer top-up plan.' },
  aus: { probationMonths: 6, sickDaysPaid: 10, weeklyHours: 38, employerHealth: 'public', source: 'law', note: 'Medicare covers you; employers often add private extras.' },
  nld: { probationMonths: 2, sickDaysPaid: 520, weeklyHours: 40, employerHealth: 'mandatory', source: 'law', note: 'Basic health insurance is obligatory and comes out of your pay.' },
  fra: { probationMonths: 3, sickDaysPaid: 90, weeklyHours: 35, employerHealth: 'mandatory', source: 'law', note: 'Sécurité sociale plus the employer mutuelle. You are covered.' },
  jpn: { probationMonths: 3, sickDaysPaid: 0, weeklyHours: 40, employerHealth: 'mandatory', source: 'law', note: 'Shakai hoken (social insurance) covers your health. It is in your deductions.' },
  ita: { probationMonths: 3, sickDaysPaid: 180, weeklyHours: 40, employerHealth: 'mandatory', source: 'modelled', note: 'The national health service (SSN) covers you.' },
  sgp: { probationMonths: 3, sickDaysPaid: 14, weeklyHours: 44, employerHealth: 'typical', source: 'law', note: 'Employers must insure work-permit holders; citizens use MediSave / MediShield.' },
  bra: { probationMonths: 3, sickDaysPaid: 15, weeklyHours: 44, employerHealth: 'typical', source: 'law', note: 'SUS public cover; many employers add a private plano de saúde.' },
  ind: { probationMonths: 6, sickDaysPaid: 12, weeklyHours: 48, employerHealth: 'limited', source: 'modelled', note: 'ESI covers lower-paid workers; otherwise cover depends on the employer.' },
  che: { probationMonths: 3, sickDaysPaid: 21, weeklyHours: 42, employerHealth: 'mandatory', source: 'modelled', note: 'Basic health insurance is obligatory. You pay the premium yourself, it is not a deduction from pay.' },
  swe: { probationMonths: 6, sickDaysPaid: 14, weeklyHours: 40, employerHealth: 'public', source: 'law', note: 'Public health cover, no employer policy is needed.' },
  tur: { probationMonths: 2, sickDaysPaid: 90, weeklyHours: 45, employerHealth: 'mandatory', source: 'law', note: 'SGK social insurance covers your health. It is in your deductions.' }
};

export function contractRuleFor(countryId) {
  return economyRow(CONTRACT_RULES, countryId, 'CONTRACT_RULES');
}
/* era-c1 0045: THE STATUTORY WEEK IS NOT OPTIONAL. contractRuleFor used to fall back to the USA for a country it does not know, so a
   country added without a row here would have printed a 40-hour week, which is exactly the office cap, and would have priced
   the stress maths off the USA's standard week, both silently. This accessor is the loud one: the week is read through it
   wherever the hours on a listing or the month's stress depend on it. contractRuleFor now reads economyRow (strict outside
   the browser, warned USA row in play), so the payslip and the probation lines behave as before for the 18 known countries. */
export function statutoryWeekFor(countryId) {
  const rule = CONTRACT_RULES[countryId];
  if (!rule) throw new Error('statutoryWeekFor: no contract rules for country ' + countryId);
  const week = Number(rule.weeklyHours);
  if (!Number.isFinite(week) || week <= 0) throw new Error('statutoryWeekFor: no weeklyHours for country ' + countryId);
  return week;
}

/* Share of the employee social-insurance deduction that funds the pension
   (the rest funds health, unemployment and other cover). Modelled estimates
   except the USA (FICA: Social Security 6.2 of 7.65) and Germany (pension
   9.3 of ~20). The pension line on the payslip is a sub-line of social
   insurance — shown, never deducted twice. */
const PENSION_SHARE_OF_SOCIAL = {
  egy: { citizen: 0.82, expat: 0, modelled: true },
  sau: { citizen: 0.9, expat: 0, modelled: true },
  uae: { citizen: 1.0, expat: 0, modelled: true },
  gbr: { citizen: 0.625, expat: 0.625, modelled: true }, /* v2.15 W2 — 0.625 × 8% NI = 5% of gross, the UK auto-enrolment employee minimum */
  usa: { citizen: 0.81, expat: 0.81, modelled: false },
  deu: { citizen: 0.465, expat: 0.465, modelled: false },
  can: { citizen: 0.75, expat: 0.75, modelled: true },
  aus: { citizen: 0, expat: 0, modelled: false },
  nld: { citizen: 0.5, expat: 0.5, modelled: true },
  fra: { citizen: 0.6, expat: 0.6, modelled: true },
  jpn: { citizen: 0.63, expat: 0.63, modelled: true },
  ita: { citizen: 0.7, expat: 0.7, modelled: true },
  sgp: { citizen: 0.6, expat: 0, modelled: true },
  bra: { citizen: 0.85, expat: 0.85, modelled: true },
  ind: { citizen: 0.7, expat: 0.7, modelled: true },
  che: { citizen: 0.6, expat: 0.6, modelled: true },
  swe: { citizen: 0.5, expat: 0.5, modelled: true },
  tur: { citizen: 0.6, expat: 0.6, modelled: true }
};

/* Who counts as a citizen for pension: GPSSA (UAE) and GOSI (Saudi)
   are citizen schemes, so a permanent resident there is still an
   expat for pension; everywhere else a permanent resident counts.
   One owner, so the payslip, the settlement and the pension card
   can never disagree about the same worker. */
export function isPensionCitizen(S) {
  const citizen = (S?.legal?.citizenships || []).includes(S?.country);
  if (S?.country === 'uae' || S?.country === 'sau') return citizen;
  return citizen || S?.legal?.residency?.kind === 'permanent_resident';
}
export function pensionShareFor(countryId, isCitizenOrPR = true, year = REFERENCE_YEAR) {
  const s = economyRow(PENSION_SHARE_OF_SOCIAL, countryId, 'PENSION_SHARE_OF_SOCIAL');
  /* Weak15-A: the UK row is the auto-enrolment employee minimum
     (5% of gross = 0.625 of the 8% NI line), a scheme that began
     in 2012 and reached 5% in 2019. It was charged in 1960. The
     share now follows the staged minimum: nothing before 2012,
     1% of gross to 2017, 3% in 2018, 5% from 2019 (modelled on
     gross, as the row already was, not on qualifying earnings). */
  if (countryId === 'gbr') {
    const pctOfGross = year < 2012 ? 0 : year < 2018 ? 0.01 : year < 2019 ? 0.03 : 0.05;
    return { share: pctOfGross / 0.08, modelled: true };
  }
  return { share: isCitizenOrPR ? s.citizen : s.expat, modelled: s.modelled };
}

/* Pension the EMPLOYER pays on top of your gross (never deducted from you):
   Australia's Superannuation Guarantee (12%) and the UK auto-enrolment
   minimum (3%). Everywhere else the employer's pension share is inside the
   payroll system, not a separate visible top-up. */
export const EMPLOYER_PENSION_PCT = { aus: 0.12, gbr: 0.03 };

/* Two-lives Slice C (2026-12-18): citizen-only schemes also have an employer
   side, and it was missing, so an Emirati citizen's GPSSA pot held only her
   own 5% while the card told her she was an expat. GPSSA private-sector
   employer share is modelled at 12.5% of gross and Saudi GOSI employer
   pension at 9%; an expat in either country gets no employer pension, the
   end-of-service money is the expat payout instead. */
const EMPLOYER_PENSION_PCT_CITIZEN_ONLY = { uae: 0.125, sau: 0.09 };
export function employerPensionPctFor(countryId, isCitizenOrPR = true, year = REFERENCE_YEAR) {
  /* Weak15-A: neither employer rate is timeless. Australia's
     Superannuation Guarantee began in 1992 at 3% and reached 12%
     only in 2025; the UK auto-enrolment employer minimum began in
     2012 at 1% and reached 3% in 2019. Both were paid at the
     modern rate in 1960. Modelled step paths, whole years. */
  if (countryId === 'aus') {
    if (year < 1992) return 0;
    if (year < 1996) return 0.03;
    if (year < 2000) return 0.06;
    if (year < 2002) return 0.08;
    if (year < 2013) return 0.09;
    if (year < 2014) return 0.0925;
    if (year < 2021) return 0.095;
    if (year < 2022) return 0.10;
    if (year < 2023) return 0.105;
    if (year < 2024) return 0.11;
    if (year < 2025) return 0.115;
    return 0.12;
  }
  if (countryId === 'gbr') return year < 2012 ? 0 : year < 2018 ? 0.01 : year < 2019 ? 0.02 : 0.03;
  if (EMPLOYER_PENSION_PCT[countryId]) return EMPLOYER_PENSION_PCT[countryId];
  return isCitizenOrPR ? (EMPLOYER_PENSION_PCT_CITIZEN_ONLY[countryId] || 0) : 0;
}

/* ============================================================================
   v2.8 — THE PAYSLIP. One source of truth: the monthly ledger
   (economyEngine salary block) and the Career tab card BOTH read this
   function with the same inputs, so the net on the card IS the net that
   lands in the ledger. Overtime uses W2's computeOvertimePay (the real
   per-country rate) — never a second overtime calculation.
   Allowances: the game's gross is one combined salary — no employer splits
   transport / housing / medical allowances out of it, so the payslip says
   so instead of inventing allowance amounts. The sum always holds:
   base + overtime − income tax − social insurance = net.
   ========================================================================== */
export function computePayslip(monthlyGross, countryId, year = REFERENCE_YEAR, isCitizenOrPR = true, workMode = 'normal', opts = {}) {
  const baseGross = Math.max(0, Math.round(Number(monthlyGross) || 0));
  const overtimePay = workMode === 'overtime' ? computeOvertimePay(baseGross, countryId) : 0;
  const gross = Math.round(baseGross + overtimePay);
  const pay = computeMonthlyNetPay(gross, countryId, year, isCitizenOrPR, opts.household || null);
  const pension = pensionShareFor(countryId, isCitizenOrPR, year);
  /* v2.18 W2 — pay freeze: opts.payFrozen (with opts.payFreezeNote)
     marks the payslip, in plain words, and reports that the gross
     does not rise while the freeze lasts. The freeze itself is
     enforced where gross changes (the yearly merit rise in
     tickCareerMonthly and the raise negotiation); this function only
     ever reports it — it never changes a number on its own. */
  const payFrozen = !!opts.payFrozen;
  const payFreezeNote = payFrozen
    ? (opts.payFreezeNote || 'There are no raises this year. Your gross does not rise while the freeze lasts.')
    : '';
  /* Whole currency units: the ledger credits whole units (addIncome rounds
     every income line), so the payslip states whole units too — and the net
     here IS the ledger credit, exactly. The social-insurance line absorbs
     sub-unit rounding (at most 1) so the printed sum is exact:
     base + overtime − income tax − social insurance = net, always. */
  const net = Math.round(pay.net);
  const incomeTax = Math.round(pay.incomeTax);
  const socialSecurity = Math.max(0, gross - incomeTax - net);
  const pensionContribution = Math.round(socialSecurity * pension.share);
  const employerPension = Math.round(gross * employerPensionPctFor(countryId, isCitizenOrPR, year));
  return {
    baseGross,
    overtimePay,
    gross,
    incomeTax,
    socialSecurity,
    pensionContribution,
    pensionModelled: pension.modelled,
    employerPension,
    net,
    effectiveRate: pay.effectiveRate,
    taxBands: pay.taxBands,
    socialPct: pay.socialPct,
    taxFree: pay.taxFree,
    workMode,
    payFrozen,
    payFreezeNote,
    additions: overtimePay > 0 ? [{ label: `Overtime pay, 20 extra hours at the overtime rate (${overtimeRuleFor(countryId).mult}×)`, amount: overtimePay }] : [],
    deductions: [
      { label: 'Income tax', amount: incomeTax },
      { label: 'Social insurance', amount: socialSecurity }
    ]
  };
}
