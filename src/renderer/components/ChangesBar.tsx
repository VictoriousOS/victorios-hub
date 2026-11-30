import { Box, Button, Flex, Text } from "@chakra-ui/react";
import { AnimatePresence, motion } from "framer-motion";
import { FaArrowRight, FaRotateLeft } from "react-icons/fa6";
import { t } from "../i18n";

interface Props {
  add: string[];
  remove: string[];
  onApply(): void;
  onDiscard(): void;
}

// Slides up from the bottom while there are unapplied changes.
export function ChangesBar({ add, remove, onApply, onDiscard }: Props) {
  const n = add.length + remove.length;
  const parts = [
    add.length ? t("toAdd", { n: add.length }) : "",
    remove.length ? t("toRemove", { n: remove.length }) : "",
  ].filter(Boolean);
  return (
    <AnimatePresence>
      {n > 0 && (
        <motion.div
          initial={{ y: 120, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 120, opacity: 0 }}
          transition={{ type: "spring", stiffness: 380, damping: 30 }}
          style={{ position: "absolute", left: 0, right: 0, bottom: 24, display: "flex", justifyContent: "center", zIndex: 5, pointerEvents: "none" }}
        >
          <Flex align="center" gap="4" px="5" py="3" rounded="full" bg="glass" backdropFilter="blur(24px) saturate(1.6)"
                borderWidth="1px" borderColor="glassBorder" shadow="2xl" pointerEvents="auto">
            <motion.div key={n} initial={{ scale: 1.6 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 15 }}>
              <Box minW="8" h="8" px="2" rounded="full" bg="accent" color="#1a1300" display="grid" placeItems="center"
                   fontWeight="bold" fontSize="sm" boxShadow="0 0 16px 3px rgba(245,198,107,0.5)">{n}</Box>
            </motion.div>
            <Text fontSize="sm" fontWeight="medium">{parts.join(", ")}</Text>
            <Button size="sm" variant="ghost" rounded="full" onClick={onDiscard}>
              <FaRotateLeft /> {t("discard")}
            </Button>
            <Button size="sm" rounded="full" onClick={onApply} color="white"
                    style={{ background: "linear-gradient(90deg, #6366f1, #8b5cf6, #ec4899)" }}>
              {t("applyChanges")} <FaArrowRight />
            </Button>
          </Flex>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
