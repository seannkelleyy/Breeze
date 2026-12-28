/**
 * Type mapping between Planner AccountType (frontend display types)
 * and ApiAssetType (backend GraphQL/DB enum values).
 *
 * Backend enums use UPPER_SNAKE_CASE with underscore prefix for numeric-starting
 * values (_401K, _403B, _457) since PostgreSQL/GraphQL enums can't start with digits.
 */

import type { AccountType } from '../types/account';
import type { ApiAssetType, ApiLiabilityType } from '../types/apiAsset';
import { accountTypeOptions, liabilityTypeOptions } from './config';

const accountTypeLabels = new Map<string, string>(
  accountTypeOptions.map((option) => [option.value, option.label]),
);
const liabilityTypeLabels = new Map<string, string>(
  liabilityTypeOptions.map((option) => [option.value, option.label]),
);

const humanizeApiType = (apiType: string): string =>
  apiType
    .replace(/^_/, '')
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

/**
 * Maps a frontend AccountType to the corresponding backend ApiAssetType.
 * Returns null for liability types (which use a separate liability_type enum in the backend).
 */
export function accountTypeToApiAssetType(accountType: AccountType): ApiAssetType | null {
  const mapping: Partial<Record<AccountType, ApiAssetType | null>> = {
    checking: 'CHECKING',
    'emergency-fund': 'EMERGENCY_FUND',
    brokerage: 'BROKERAGE',
    '401k': '_401K',
    '403b': '_403B',
    '457': '_457',
    'roth-ira': 'ROTH_IRA',
    'traditional-ira': 'TRADITIONAL_IRA',
    hsa: 'HSA',
    home: 'HOME',
    vehicle: 'VEHICLE',
    other: 'OTHER',
    // Liability types map to null — they use liability_type in the backend
    'student-loan': null,
    'credit-card': null,
    'personal-loan': null,
    'auto-loan': null,
    mortgage: null,
  };

  return mapping[accountType] ?? null;
}

/**
 * Maps a backend ApiAssetType to the corresponding frontend AccountType.
 */
export function apiAssetTypeToAccountType(apiType: ApiAssetType): AccountType {
  const mapping: Record<ApiAssetType, AccountType> = {
    CHECKING: 'checking',
    EMERGENCY_FUND: 'emergency-fund',
    BROKERAGE: 'brokerage',
    _401K: '401k',
    _403B: '403b',
    _457: '457',
    ROTH_IRA: 'roth-ira',
    TRADITIONAL_IRA: 'traditional-ira',
    HSA: 'hsa',
    HOME: 'home',
    VEHICLE: 'vehicle',
    OTHER: 'other',
  };

  return mapping[apiType];
}

/** Human-readable label for an API asset type (e.g. `ROTH_IRA` → "Roth IRA"). */
export function apiAssetTypeLabel(apiType: string): string {
  const accountType = apiAssetTypeToAccountType(apiType as ApiAssetType) as AccountType | undefined;
  return (accountType && accountTypeLabels.get(accountType)) ?? humanizeApiType(apiType);
}

/** Human-readable label for an API liability type (e.g. `AUTO_LOAN` → "Auto Loan"). */
export function apiLiabilityTypeLabel(apiType: string): string {
  const accountType = apiLiabilityTypeToAccountType(apiType as ApiLiabilityType) as
    AccountType | undefined;
  return (accountType && liabilityTypeLabels.get(accountType)) ?? humanizeApiType(apiType);
}

/**
 * Maps a frontend AccountType to the corresponding backend ApiLiabilityType.
 * Returns 'OTHER' for non-liability types.
 */
export function accountTypeToApiLiabilityType(accountType: AccountType): ApiLiabilityType {
  const mapping: Partial<Record<AccountType, ApiLiabilityType>> = {
    'student-loan': 'STUDENT_LOAN',
    'credit-card': 'CREDIT_CARD',
    'personal-loan': 'PERSONAL_LOAN',
    'auto-loan': 'AUTO_LOAN',
    mortgage: 'MORTGAGE',
  };

  return mapping[accountType] ?? 'OTHER';
}

/**
 * Maps a backend ApiLiabilityType to the corresponding frontend AccountType.
 */
export function apiLiabilityTypeToAccountType(apiType: ApiLiabilityType): AccountType {
  const mapping: Record<ApiLiabilityType, AccountType> = {
    STUDENT_LOAN: 'student-loan',
    CREDIT_CARD: 'credit-card',
    PERSONAL_LOAN: 'personal-loan',
    AUTO_LOAN: 'auto-loan',
    MORTGAGE: 'mortgage',
    OTHER: 'other',
  };

  return mapping[apiType];
}
