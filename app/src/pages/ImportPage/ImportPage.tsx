import {
  Alert,
  Badge,
  Box,
  Button,
  Container,
  FileInput,
  Group,
  ScrollArea,
  Select,
  Stack,
  Table,
  Text,
  ThemeIcon,
  Title,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import {
  IconAlertTriangle,
  IconCheck,
  IconFileImport,
  IconInfoCircle,
  IconUpload,
} from '@tabler/icons-react';
import { useCallback, useMemo, useReducer, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';

import { extensionsOf, seasonsOfExtension } from '../../config/gameVersions';
import { useAuth, useRealmAccess } from '../../contexts';
import { useUploadLootImport, useUserRealm } from '../../hooks/queries';
import { useGameVersion } from '../../hooks/useGameVersion';
import { useRouteParams } from '../../hooks/useRouteParams';
import { Permission } from '../../types/permissions';
import { initialState, reducer } from './ImportPage.reducers';
import type { SlimRow } from './utils';
import { detectDelimiter, parseRCLCText, rowsToSlim, unknownResponses } from './utils';

/** Réponses RCLootCouncil reconnues par l'application. */
const KNOWN_RESPONSES = [
  'Upgrade',
  'Best in Slot',
  'Minor Upgrade',
  'Transmog',
  'Proc',
  'Off-spec',
];

const PREVIEW_LIMIT = 200;
const COLUMNS: (keyof SlimRow)[] = ['player', 'date', 'itemID', 'response', 'instance', 'owner'];

const panelStyle = {
  background: 'var(--mantine-color-app-8)',
  borderRadius: 8,
  border: '1px solid #2f2f2f',
};
const inputStyles = {
  input: { background: 'var(--mantine-color-app-7)', border: '1px solid #2f2f2f' },
};

/** Message d'une erreur rejetée par apiClient (corps `{ error, message }` ou Error). */
function errorMessage(e: unknown): string {
  if (e instanceof Error) return e.message;
  if (typeof e === 'object' && e) {
    const body = e as { message?: unknown; error?: unknown };
    return String(body.message ?? body.error ?? JSON.stringify(e));
  }
  return String(e);
}

/**
 * Import du butin d'un raid depuis l'export texte de RCLootCouncil : chaque
 * objet est rattaché au joueur qui l'a reçu, puis alimente le suivi et
 * l'indication « déjà reçu » des wishlists (SIMS-161).
 */
export default function ImportPage() {
  const { t } = useTranslation('lootImport');
  const { hasPermission } = useRealmAccess();
  const { user } = useAuth();
  const navigate = useNavigate();
  const canImport = hasPermission(Permission.IMPORT_SIMC);

  const { extension: routeExtension, season: routeSeason } = useRouteParams();
  const { data: realmData } = useUserRealm(user?.id ? String(user.id) : null);
  const realmId = realmData?.id ?? null;
  const upload = useUploadLootImport();

  const [selectedExtension, setSelectedExtension] = useState<string>(routeExtension);
  const [selectedSeason, setSelectedSeason] = useState<string>(routeSeason);
  // Réponses inconnues que l'officier a choisi de garder telles quelles.
  const [keptResponses, setKeptResponses] = useState<string[]>([]);

  const gameVersion = useGameVersion();
  const extensionOptions = extensionsOf(gameVersion).map((e) => ({ value: e, label: e }));
  const seasonOptions = seasonsOfExtension(selectedExtension).map((s) => ({
    value: s,
    label: s,
  }));

  const [state, dispatch] = useReducer(reducer, initialState);
  const { csvText, rowsAll, status, detectedDelimiter, fileName, skippedPlayers } = state;
  const { ambiguousPlayers } = state;

  const handleFile = useCallback(
    (file?: File | null) => {
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const text = String(reader.result || '');
        dispatch({ type: 'SET_CSV_TEXT', payload: text });
        dispatch({ type: 'SET_DETECTED_DELIMITER', payload: detectDelimiter(text.slice(0, 4000)) });
        dispatch({ type: 'SET_FILE_NAME', payload: file.name || 'uploaded.txt' });
        dispatch({ type: 'SET_IMPORT_REPORT', payload: { skipped: [], ambiguous: [] } });
        setKeptResponses([]);

        const rows = parseRCLCText(text);
        const slim = rows.length > 0 ? rowsToSlim(rows) : [];
        dispatch({ type: 'SET_ROWS_ALL', payload: slim });
        dispatch({
          type: 'SET_STATUS',
          payload:
            slim.length === 0 ? t('status.empty') : t('status.parsed', { count: slim.length }),
        });
      };
      reader.readAsText(file, 'utf-8');
    },
    [t],
  );

  const handleUpload = async () => {
    if (rowsAll.length === 0 || !realmId) return;
    dispatch({ type: 'SET_STATUS', payload: t('status.sending') });
    try {
      const data = await upload.mutateAsync({
        filename: fileName || 'uploaded.txt',
        rows: rowsAll,
        realmId,
        extension: selectedExtension,
        season: selectedSeason,
      });
      dispatch({ type: 'SET_STATUS', payload: t('status.done', { id: data.importID }) });
      dispatch({
        type: 'SET_IMPORT_REPORT',
        payload: { skipped: data.skippedPlayers ?? [], ambiguous: data.ambiguousPlayers ?? [] },
      });
      notifications.show({
        title: t('notify.success_title'),
        message: t('notify.success_message', { count: data.importedCount }),
        color: 'green',
        icon: <IconCheck size={16} />,
      });
    } catch (e: unknown) {
      const message = errorMessage(e);
      dispatch({ type: 'SET_STATUS', payload: message });
      notifications.show({ title: t('notify.error_title'), message, color: 'red' });
    }
  };

  const unknown = useMemo(
    () =>
      unknownResponses(rowsAll, KNOWN_RESPONSES).filter(
        ({ value }) => !keptResponses.includes(value),
      ),
    [rowsAll, keptResponses],
  );
  const toReview = unknown.reduce((sum, { count }) => sum + count, 0);

  if (!canImport) {
    navigate('/');
    return null;
  }

  const canSubmit = !!csvText && rowsAll.length > 0 && !!realmId && !upload.isPending;
  const delimiterLabel = t(
    `delimiters.${detectedDelimiter === '\t' ? 'tab' : detectedDelimiter === ';' ? 'semicolon' : 'comma'}`,
  );

  return (
    <Container size="xl" py="xl">
      <Stack gap="xl">
        <Group gap="md" wrap="nowrap" align="flex-start">
          <ThemeIcon size={44} radius="md" variant="light" color="brand">
            <IconFileImport size={24} />
          </ThemeIcon>
          <div>
            <Title order={2}>{t('title')}</Title>
            <Text size="sm" c="dimmed">
              {t('subtitle')}
            </Text>
          </div>
        </Group>

        {gameVersion === 'forever' && (
          <Alert icon={<IconInfoCircle size={16} />} color="blue" variant="light">
            <Text size="sm">{t('forever_hint')}</Text>
          </Alert>
        )}

        <Box p="lg" style={panelStyle}>
          <Stack gap="md">
            <Text size="sm" fw={600} c="dimmed" tt="uppercase" lts={1}>
              {t('config_title')}
            </Text>
            <Group grow>
              <Select
                label={t('extension')}
                value={selectedExtension}
                data={extensionOptions}
                onChange={(v) => {
                  if (!v) return;
                  setSelectedExtension(v);
                  setSelectedSeason(seasonsOfExtension(v)[0] ?? '');
                }}
                styles={inputStyles}
              />
              <Select
                label={t('season')}
                value={selectedSeason}
                data={seasonOptions}
                onChange={(v) => v && setSelectedSeason(v)}
                styles={inputStyles}
              />
            </Group>
          </Stack>
        </Box>

        <Box p="lg" style={panelStyle}>
          <Stack gap="md">
            <Text size="sm" fw={600} c="dimmed" tt="uppercase" lts={1}>
              {t('file_title')}
            </Text>

            <FileInput
              accept=".csv,.txt"
              onChange={handleFile}
              placeholder={t('file_placeholder')}
              leftSection={<IconUpload size={16} />}
              styles={inputStyles}
            />

            {rowsAll.length > 0 && (
              <Group gap="sm">
                <Badge variant="light" color="brand">
                  {t('rows', { count: rowsAll.length })}
                </Badge>
                <Badge variant="outline" color="gray">
                  {t('delimiter', { value: delimiterLabel })}
                </Badge>
                {toReview > 0 ? (
                  <Badge variant="light" color="yellow">
                    {t('to_review', { count: toReview })}
                  </Badge>
                ) : (
                  <Badge variant="light" color="green">
                    {t('ready')}
                  </Badge>
                )}
              </Group>
            )}

            {unknown.length > 0 && (
              <Alert
                icon={<IconAlertTriangle size={16} />}
                color="yellow"
                variant="light"
                title={t('unknown_title')}
              >
                <Stack gap="xs">
                  <Text size="sm">{t('unknown_text')}</Text>
                  {unknown.map(({ value, count }) => (
                    <Group key={value} gap="sm" wrap="wrap">
                      <Text size="sm" style={{ minWidth: 200 }}>
                        {t('unknown_value', { value, count })}
                      </Text>
                      <Select
                        size="xs"
                        aria-label={t('unknown_value', { value, count })}
                        placeholder={t('keep_as_is')}
                        data={[
                          ...KNOWN_RESPONSES.map((r) => ({ value: r, label: r })),
                          { value: '__keep', label: t('keep_as_is') },
                        ]}
                        value={null}
                        onChange={(next) => {
                          if (!next) return;
                          if (next === '__keep') setKeptResponses((kept) => [...kept, value]);
                          else
                            dispatch({
                              type: 'REPLACE_RESPONSE',
                              payload: { from: value, to: next },
                            });
                        }}
                        style={{ minWidth: 200 }}
                      />
                    </Group>
                  ))}
                </Stack>
              </Alert>
            )}

            <Group>
              <Button
                leftSection={<IconUpload size={16} />}
                onClick={handleUpload}
                disabled={!canSubmit}
                loading={upload.isPending}
              >
                {t('import_btn')}
              </Button>
              {status && (
                <Text size="sm" c="dimmed">
                  {status}
                </Text>
              )}
            </Group>
          </Stack>
        </Box>

        {skippedPlayers.length > 0 && (
          <Alert
            icon={<IconAlertTriangle size={16} />}
            color="orange"
            variant="light"
            title={t('skipped_title', { count: skippedPlayers.length })}
          >
            <Text size="sm" mb="xs">
              {t('skipped_text')}
            </Text>
            <Group gap="xs">
              {skippedPlayers.map((p) => (
                <Badge key={p} variant="outline" color="orange" size="sm">
                  {p}
                </Badge>
              ))}
            </Group>
          </Alert>
        )}

        {ambiguousPlayers.length > 0 && (
          <Alert
            icon={<IconAlertTriangle size={16} />}
            color="orange"
            variant="light"
            title={t('ambiguous_title', { count: ambiguousPlayers.length })}
          >
            <Text size="sm" mb="xs">
              {t('ambiguous_text')}
            </Text>
            <Group gap="xs">
              {ambiguousPlayers.map((p) => (
                <Badge key={p} variant="outline" color="orange" size="sm">
                  {p}
                </Badge>
              ))}
            </Group>
          </Alert>
        )}

        {rowsAll.length > 0 && (
          <Box style={{ ...panelStyle, overflow: 'hidden' }}>
            <Box px="lg" py="md" style={{ borderBottom: '1px solid #2f2f2f' }}>
              <Text size="sm" fw={600} c="dimmed" tt="uppercase" lts={1}>
                {t('preview_title', {
                  shown: Math.min(rowsAll.length, PREVIEW_LIMIT),
                  total: rowsAll.length,
                })}
              </Text>
            </Box>

            <ScrollArea type="auto" scrollbarSize={8}>
              <Table verticalSpacing="xs" fz="sm" style={{ minWidth: 700 }}>
                <Table.Thead>
                  <Table.Tr style={{ borderBottom: '1px solid #2f2f2f' }}>
                    {COLUMNS.map((h) => (
                      <Table.Th key={h} c="dimmed" style={{ fontWeight: 500 }}>
                        {t(`columns.${h}`)}
                      </Table.Th>
                    ))}
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {rowsAll.slice(0, PREVIEW_LIMIT).map((r, idx) => (
                    <Table.Tr
                      key={`${r.player}-${r.date}-${r.time}-${r.itemID}-${idx}`}
                      style={{
                        borderBottom: '1px solid #1f1f1f',
                        background: idx % 2 === 0 ? 'rgba(255,255,255,0.015)' : 'transparent',
                      }}
                    >
                      {COLUMNS.map((h) =>
                        h === 'response' ? (
                          <Table.Td key={h}>
                            <Badge
                              variant="light"
                              color={KNOWN_RESPONSES.includes(r.response) ? 'brand' : 'yellow'}
                              size="sm"
                              style={{ textTransform: 'none' }}
                            >
                              {r.response || '—'}
                            </Badge>
                          </Table.Td>
                        ) : (
                          <Table.Td key={h} c="dimmed">
                            {r[h]}
                          </Table.Td>
                        ),
                      )}
                    </Table.Tr>
                  ))}
                </Table.Tbody>
              </Table>
            </ScrollArea>
          </Box>
        )}
      </Stack>
    </Container>
  );
}
