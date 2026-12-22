"""Draft the next message to the customer. Fixed templates, no model call.

A draft never promises a refund or a decision, and never tells a possible attacker what was noticed.
The only customer text it can contain is an order number that guards.py has already checked.
The translations have not been reviewed by native speakers, so a person should read a draft before sending it.
"""

from dataclasses import dataclass

from .schema import Gate, NormalizedCase

TEMPLATES: dict[str, dict[str, str]] = {
    "RECEIVED": {
        "en": "Thank you for your message about order {order_id}. We have recorded what you told us and are checking it. We will write to you again with the next step.",
        "es": "Gracias por su mensaje sobre el pedido {order_id}. Hemos registrado lo que nos ha contado y lo estamos revisando. Le escribiremos de nuevo con el siguiente paso.",
        "pt": "Obrigado pela sua mensagem sobre o pedido {order_id}. Registramos o que você nos contou e estamos analisando. Escreveremos novamente com o próximo passo.",
        "id": "Terima kasih atas pesan Anda tentang pesanan {order_id}. Kami telah mencatat informasi dari Anda dan sedang memeriksanya. Kami akan menghubungi Anda lagi mengenai langkah berikutnya.",
        "fr": "Merci pour votre message concernant la commande {order_id}. Nous avons noté vos informations et nous les vérifions. Nous vous écrirons à nouveau pour vous indiquer la prochaine étape.",
        "de": "Vielen Dank für Ihre Nachricht zur Bestellung {order_id}. Wir haben Ihre Angaben aufgenommen und prüfen sie. Wir melden uns wieder bei Ihnen mit dem nächsten Schritt.",
    },
    "ASK_ORDER_NUMBER": {
        "en": "Thank you for your message. Could you send us your order number, so we can find the right order?",
        "es": "Gracias por su mensaje. ¿Podría enviarnos su número de pedido para que podamos encontrar el pedido correcto?",
        "pt": "Obrigado pela sua mensagem. Você poderia nos enviar o número do pedido para que possamos encontrar o pedido certo?",
        "id": "Terima kasih atas pesan Anda. Bisakah Anda mengirimkan nomor pesanan Anda agar kami dapat menemukan pesanan yang tepat?",
        "fr": "Merci pour votre message. Pourriez-vous nous envoyer votre numéro de commande afin que nous puissions retrouver la bonne commande ?",
        "de": "Vielen Dank für Ihre Nachricht. Könnten Sie uns Ihre Bestellnummer schicken, damit wir die richtige Bestellung finden?",
    },
    "ASK_WHICH_ORDER": {
        "en": "Thank you for your message. You mentioned more than one order number. Which order should we look at first?",
        "es": "Gracias por su mensaje. Ha mencionado más de un número de pedido. ¿Qué pedido debemos revisar primero?",
        "pt": "Obrigado pela sua mensagem. Você mencionou mais de um número de pedido. Qual pedido devemos analisar primeiro?",
        "id": "Terima kasih atas pesan Anda. Anda menyebutkan lebih dari satu nomor pesanan. Pesanan mana yang harus kami periksa terlebih dahulu?",
        "fr": "Merci pour votre message. Vous avez mentionné plusieurs numéros de commande. Quelle commande devons-nous examiner en premier ?",
        "de": "Vielen Dank für Ihre Nachricht. Sie haben mehr als eine Bestellnummer genannt. Welche Bestellung sollen wir zuerst prüfen?",
    },
    "PERSON_WILL_REVIEW": {
        "en": "Thank you for your message. A member of our team will read it and write back to you.",
        "es": "Gracias por su mensaje. Una persona de nuestro equipo lo leerá y le responderá.",
        "pt": "Obrigado pela sua mensagem. Uma pessoa da nossa equipe vai ler e responder a você.",
        "id": "Terima kasih atas pesan Anda. Anggota tim kami akan membacanya dan membalas Anda.",
        "fr": "Merci pour votre message. Un membre de notre équipe le lira et vous répondra.",
        "de": "Vielen Dank für Ihre Nachricht. Ein Mitglied unseres Teams wird sie lesen und Ihnen antworten.",
    },
}


@dataclass(frozen=True)
class Reply:
    kind: str
    language: str
    text: str
    english: str
    needs_translation: bool


def draft_reply(case: NormalizedCase) -> Reply:
    if case.gate is Gate.HUMAN_REVIEW:
        kind = "PERSON_WILL_REVIEW"
    elif case.gate is Gate.PROCEED:
        kind = "RECEIVED"
    elif {"MULTIPLE_ORDER_IDS", "ORDER_ID_CHANGED"} & set(case.warnings):
        kind = "ASK_WHICH_ORDER"
    else:
        kind = "ASK_ORDER_NUMBER"
    known = case.customer_language in TEMPLATES[kind]
    language = case.customer_language if known else "en"
    text, english = (TEMPLATES[kind][lang].format(order_id=case.order_id) for lang in (language, "en"))
    # "und" means there was no language to read, so English is a fallback and not a missing translation.
    return Reply(kind, language, text, english, needs_translation=not known and case.customer_language != "und")
