'use client';

import { useState } from 'react';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { CheckCircle2, LinkIcon, RotateCw, Trash2 } from 'lucide-react';
import { PlaidLinkButton } from './PlaidLinkButton';
import { useCurrentUser } from '@/lib/providers/CurrentUserProvider';
import { formatCurrencyWithCode } from '@/lib/utils';
import { CardLoader } from '@/components/common/CardLoader';
import { EmptyState } from '@/components/common/EmptyState';
import { formatTimestampDate } from '@/lib/dates';
import { ErrorState } from '@/components/common/ErrorState';
import { useAssets, useLiabilities } from '@/features/assets/hooks';
import {
  usePlaidConnections,
  usePlaidAccounts,
  useSyncPlaidConnection,
  useDeletePlaidConnection,
} from '@/features/connections/hooks/usePlaid';

const formatBalance = (balance: string | null, currency: string | null) => {
  if (!balance) return '—';
  const num = Number(balance);
  if (Number.isNaN(num)) return balance;
  return formatCurrencyWithCode(num, currency || 'USD', { maximumFractionDigits: 2 });
};

const LinkedPlannerAccounts = ({ plaidAccountId }: { plaidAccountId: string }) => {
  const { data: assets = [] } = useAssets();
  const { data: liabilities = [] } = useLiabilities();

  const linkedAssets = assets.filter((a) => a.plaidAccountId === plaidAccountId);
  const linkedLiabilities = liabilities.filter((l) => l.plaidAccountId === plaidAccountId);

  if (linkedAssets.length === 0 && linkedLiabilities.length === 0) {
    return null;
  }

  return (
    <div className="mt-2 flex flex-wrap gap-1.5">
      {linkedAssets.map((a) => (
        <Badge key={a.id} variant="secondary" className="text-xs">
          {a.name}
        </Badge>
      ))}
      {linkedLiabilities.map((l) => (
        <Badge key={l.id} variant="destructive" className="text-xs">
          {l.name}
        </Badge>
      ))}
    </div>
  );
};

const ConnectionAccounts = ({ connectionId }: { connectionId: string }) => {
  const { data: accounts, isLoading } = usePlaidAccounts(connectionId);

  if (isLoading) {
    return <CardLoader label="Loading accounts…" className="py-2" />;
  }

  if (!accounts || accounts.length === 0) {
    return (
      <EmptyState
        title="No accounts found"
        description="Try syncing this connection."
        className="py-4"
      />
    );
  }

  return (
    <div className="space-y-3">
      <h4 className="text-sm font-medium">Accounts</h4>
      <ul className="space-y-2">
        {accounts.map((account) => (
          <li key={account.id} className="rounded-md border p-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">
                {account.name}
                {account.subtype && ` (${account.subtype})`}
              </span>
              <span className="font-mono">
                {formatBalance(account.currentBalance, account.isoCurrencyCode)}
              </span>
            </div>
            <LinkedPlannerAccounts plaidAccountId={account.id} />
          </li>
        ))}
      </ul>
    </div>
  );
};

export function ConnectionsDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { userId } = useCurrentUser();
  const { data: connections, isLoading } = usePlaidConnections(userId);
  const { mutate: syncConnection, isPending: isSyncing } = useSyncPlaidConnection();
  const { mutate: deleteConnection, isPending: isDeleting } = useDeletePlaidConnection();
  const [syncStatus, setSyncStatus] = useState<'idle' | 'success' | 'error'>('idle');

  const handleSync = (connectionId: string) => {
    syncConnection(connectionId, {
      onSuccess: () => {
        setSyncStatus('success');
        setTimeout(() => setSyncStatus('idle'), 3000);
      },
      onError: () => {
        setSyncStatus('error');
        setTimeout(() => setSyncStatus('idle'), 3000);
      },
    });
  };

  const handleDisconnect = (connectionId: string) => {
    deleteConnection(connectionId);
  };

  const connectionList = connections || [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Bank Connections</DialogTitle>
          <DialogDescription>
            Connect your bank accounts and investment accounts for automatic sync.
          </DialogDescription>
        </DialogHeader>

        {syncStatus === 'success' && (
          <div className="border-success/30 bg-success/10 rounded-lg border p-4">
            <div className="text-success flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4" />
              <span>Successfully synced your accounts</span>
            </div>
          </div>
        )}

        {syncStatus === 'error' && (
          <ErrorState title="Failed to sync accounts" description="Please try again." />
        )}

        <Card>
          <CardHeader>
            <CardTitle>Connect a New Account</CardTitle>
            <CardDescription>
              Use Plaid Link to securely connect your bank and investment accounts
            </CardDescription>
          </CardHeader>
          <CardContent>
            <PlaidLinkButton />
          </CardContent>
        </Card>

        {isLoading ? (
          <Card>
            <CardContent>
              <CardLoader label="Loading connections…" className="py-6" />
            </CardContent>
          </Card>
        ) : connectionList.length > 0 ? (
          <div className="space-y-4">
            {connectionList.map((connection) => (
              <Card key={connection.id}>
                <CardHeader className="flex flex-row items-center justify-between space-y-0">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <LinkIcon className="h-4 w-4" />
                      {connection.institutionName || 'Connected Institution'}
                    </CardTitle>
                    <CardDescription>
                      Connected {formatTimestampDate(connection.createdAt)}
                      {connection.environment && ` · ${connection.environment}`}
                    </CardDescription>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      onClick={() => handleSync(connection.id)}
                      disabled={isSyncing}
                      variant="outline"
                      size="sm"
                    >
                      <RotateCw className={`mr-2 h-4 w-4 ${isSyncing ? 'animate-spin' : ''}`} />
                      Sync
                    </Button>
                    <Button
                      onClick={() => handleDisconnect(connection.id)}
                      disabled={isDeleting}
                      variant="destructive"
                      size="sm"
                    >
                      <Trash2 className="mr-2 h-4 w-4" />
                      Disconnect
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <ConnectionAccounts connectionId={connection.id} />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card>
            <CardContent>
              <EmptyState
                icon={LinkIcon}
                title="No connected accounts yet"
                description="Connect your first account to get started."
              />
            </CardContent>
          </Card>
        )}
      </DialogContent>
    </Dialog>
  );
}
