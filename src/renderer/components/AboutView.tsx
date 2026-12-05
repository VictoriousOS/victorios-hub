import { Badge, Box, Flex, Heading, Link, SimpleGrid, Text } from "@chakra-ui/react";
import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { FaArrowUpRightFromSquare, FaCheck } from "react-icons/fa6";
import { communityParts, ownParts, type AboutPart } from "../about";
import { hub } from "../hub";
import { localized, t } from "../i18n";

// About VictoriOS: what it adds to Kubuntu, which of its packages are installed (and their
// versions), and the community projects it is built from, with their authors and licenses.
export function AboutView() {
  const [versions, setVersions] = useState<Record<string, string> | null>(null);
  useEffect(() => {
    const names = ownParts.flatMap((p) => (p.pkg ? [p.pkg] : []));
    hub.packages(names).then(setVersions, () => setVersions({}));
  }, []);

  return (
    <Box>
      <Heading size="sm" mb="1">{t("aboutOwn")}</Heading>
      <Text fontSize="sm" color="fg.muted" mb="4">{t("aboutOwnNote")}</Text>
      <Grid parts={ownParts} versions={versions} />
      <Heading size="sm" mt="10" mb="1">{t("aboutCommunity")}</Heading>
      <Text fontSize="sm" color="fg.muted" mb="4">{t("aboutCommunityNote")}</Text>
      <Grid parts={communityParts} versions={versions} />
    </Box>
  );
}

function Grid({ parts, versions }: { parts: AboutPart[]; versions: Record<string, string> | null }) {
  return (
    <SimpleGrid minChildWidth="300px" gap="4">
      {parts.map((p, i) => (
        <motion.div key={p.id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.04, type: "spring", stiffness: 260, damping: 24 }}>
          <Part part={p} version={p.pkg && versions ? versions[p.pkg] ?? null : undefined} />
        </motion.div>
      ))}
    </SimpleGrid>
  );
}

/** version: a string when installed, null when not, undefined when not known (yet). */
function Part({ part, version }: { part: AboutPart; version: string | null | undefined }) {
  const { name, description } = localized(part.text);
  const Icon = part.icon;
  return (
    <Flex h="full" direction="column" gap="2" p="4" rounded="2xl" bg="glass" backdropFilter="blur(20px)"
          borderWidth="1px" borderColor="glassBorder">
      <Flex align="center" gap="3">
        <Box w="9" h="9" flexShrink={0} rounded="lg" display="grid" placeItems="center" color="accent"
             bg="rgba(245,198,107,0.10)" borderWidth="1px" borderColor="rgba(245,198,107,0.25)">
          <Icon size={16} />
        </Box>
        <Box flex="1" minW="0">
          <Text fontWeight="semibold" lineHeight="1.2">{name}</Text>
          {part.by && (
            <Text fontSize="xs" color="fg.subtle">{t("aboutBy", { by: part.by, license: part.license ?? "" })}</Text>
          )}
        </Box>
      </Flex>
      <Text fontSize="sm" color="fg.muted" flex="1">{description}</Text>
      <Flex align="center" gap="2" wrap="wrap" fontSize="xs">
        {part.pkg && version && (
          <Badge colorPalette="green" variant="subtle" rounded="full"><FaCheck /> {t("aboutInstalled", { v: version })}</Badge>
        )}
        {part.pkg && version === null && (
          <Badge colorPalette="gray" variant="subtle" rounded="full">{t("aboutNotInstalled")}</Badge>
        )}
        {part.pkg && <Text fontFamily="mono" color="fg.subtle">{part.pkg}</Text>}
        <Box flex="1" />
        <Link href={part.url} target="_blank" rel="noreferrer" color="accent" display="inline-flex" alignItems="center" gap="1">
          {part.url.replace(/^https:\/\/(www\.)?/, "")} <FaArrowUpRightFromSquare size={10} />
        </Link>
      </Flex>
    </Flex>
  );
}
