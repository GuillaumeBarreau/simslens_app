import { Container, Group, Stack, Text, ThemeIcon, Title } from '@mantine/core';
import { IconListDetails } from '@tabler/icons-react';
import { useRouteParams } from 'hooks/useRouteParams';
import { RosterLootTable } from 'pages/WishlistPage/components/RosterLootTable';
import wishlistClasses from 'pages/WishlistPage/WishlistPage.module.css';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';

/**
 * Butin du roster (SIMS-122) : par boss, chaque objet et les personnages qui
 * l'ont dans leur wishlist. Page à part entière, à la place que tenait la page
 * Droptimizer pour les versions à sims ; elle sert Retail comme WoW Forever.
 */
export default function RosterLootPage() {
  const { t } = useTranslation('common');
  const { guild, extension } = useRouteParams();
  const navigate = useNavigate();

  // « Voir dans le roster » : la vue roster de la wishlist, sur l'objet choisi.
  const showItemInRoster = (itemId: number) =>
    navigate(`/${guild}/${extension}/wishlist?view=roster&item=${itemId}`);

  return (
    // Le tableau reprend les couleurs de la page Wishlist (variables de `.page`).
    <Container size="xl" py="xl" className={wishlistClasses.page}>
      <Stack gap="lg">
        <Group gap="sm">
          <ThemeIcon size={40} radius="md" variant="light" color="brand.5">
            <IconListDetails size={22} />
          </ThemeIcon>
          <div>
            <Title order={2}>{t('navigation.roster_loot')}</Title>
            <Text c="dimmed" size="sm">
              {t('navigation.roster_loot_desc')}
            </Text>
          </div>
        </Group>
        <RosterLootTable
          region="eu"
          realm={guild!}
          onShowInRoster={showItemInRoster}
          withHeading={false}
        />
      </Stack>
    </Container>
  );
}
