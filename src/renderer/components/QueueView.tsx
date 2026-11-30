import { Badge, Box, Button, Flex, Text } from "@chakra-ui/react";
import { AnimatePresence, motion } from "framer-motion";
import { FaClock, FaRotate, FaXmark } from "react-icons/fa6";
import type { Feature } from "../../shared/types";
import { t } from "../i18n";

/** Advanced mode: the changes waiting for an internet connection. */
export function QueueView({ queue, features, onRetry, onRemove }: {
  queue: string[];
  features: Record<string, Feature>;
  onRetry(): void;
  onRemove(id: string): void;
}) {
  if (queue.length === 0) {
    return (
      <Flex direction="column" align="center" gap="3" mt="16" color="fg.muted">
        <FaClock size={28} />
        <Text>{t("queueEmpty")}</Text>
      </Flex>
    );
  }
  return (
    <Box>
      <Flex mb="4">
        <Button size="sm" rounded="full" onClick={onRetry}
                style={{ background: "linear-gradient(90deg, #6366f1, #8b5cf6)", color: "white" }}>
          <FaRotate /> {t("retryNow")}
        </Button>
      </Flex>
      <AnimatePresence>
        {queue.map((token) => {
          const off = token.startsWith("-");
          const [id, parts] = token.replace(/^-/, "").split("@");
          return (
            <motion.div key={token} layout initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 16 }}>
              <Flex align="center" gap="3" mb="2" px="4" py="3" rounded="xl" bg="glass" borderWidth="1px"
                    borderColor="glassBorder" backdropFilter="blur(20px)">
                <Badge colorPalette={off ? "orange" : "green"} variant="subtle" rounded="full">
                  {off ? t("remove") : t("add")}
                </Badge>
                <Box flex="1" minW="0">
                  <Text fontWeight="medium">{features[id]?.name ?? id}</Text>
                  {parts && <Text fontSize="xs" color="fg.subtle" fontFamily="mono" truncate>{parts.split("+").join(", ")}</Text>}
                </Box>
                <Button size="xs" variant="ghost" rounded="full" onClick={() => onRemove(id)}>
                  <FaXmark /> {t("removeFromQueue")}
                </Button>
              </Flex>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </Box>
  );
}
