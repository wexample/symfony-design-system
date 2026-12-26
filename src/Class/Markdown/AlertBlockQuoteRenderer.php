<?php

namespace Wexample\SymfonyDesignSystem\Class\Markdown;

use League\CommonMark\Extension\CommonMark\Node\Block\BlockQuote;
use League\CommonMark\Extension\CommonMark\Node\Inline\Link;
use League\CommonMark\Extension\CommonMark\Renderer\Block\BlockQuoteRenderer;
use League\CommonMark\Node\Block\Paragraph;
use League\CommonMark\Node\Inline\Newline;
use League\CommonMark\Node\Inline\Text;
use League\CommonMark\Node\Node;
use League\CommonMark\Renderer\ChildNodeRendererInterface;
use League\CommonMark\Renderer\NodeRendererInterface;
use League\CommonMark\Util\HtmlElement;
use Symfony\Bridge\Twig\Extension\TranslationExtension;
use Throwable;
use Twig\Environment;
use Wexample\SymfonyLoader\Rendering\RenderPass;

/**
 * A quote opening on GitHub's alert — `> [!NOTE] What to keep` — drawn as the
 * design system's message: an aside of the text, in the colour of its kind,
 * the rest of its first line its title, what follows its body.
 *
 * Two kinds of the design system's own, read the same way:
 * - `> [!SEE]` and its links: what to read next, each link a card of the
 *   design system's (`block--link`), « Read also » over its words;
 * - `> [!CHAPTER] What the part is about`: a band opening a part of the text,
 *   its title in large, what follows under it.
 *
 * Drawn through `message_*()`, which registers the message's styles with the
 * page, so it needs the render pass of the page it lands in. Without one — a
 * conversion made outside any page —, an aside with its title in bold comes
 * out instead; a quote without the alert's mark is a quote, as CommonMark
 * draws it.
 */
final class AlertBlockQuoteRenderer implements NodeRendererInterface
{
    /** The alert's kinds, and the message each one is drawn as. */
    private const array MESSAGES = [
        'NOTE' => 'info',
        'TIP' => 'success',
        'IMPORTANT' => 'info',
        'WARNING' => 'warning',
        'CAUTION' => 'error',
        'SEE' => 'see',
        'CHAPTER' => 'chapter',
    ];

    private const string MARK = '/^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION|SEE|CHAPTER)\]\s*(.*)$/i';

    private const string SEE_LABEL = 'WexampleSymfonyDesignSystemBundle.common.system::frontend.see.label';

    private readonly BlockQuoteRenderer $fallback;

    /**
     * The pass of the page being drawn, for the time of one conversion.
     */
    private ?RenderPass $renderPass = null;

    public function __construct(
        private readonly Environment $twig,
    ) {
        $this->fallback = new BlockQuoteRenderer();
    }

    public function setRenderPass(?RenderPass $renderPass): void
    {
        $this->renderPass = $renderPass;
    }

    public function render(
        Node $node,
        ChildNodeRendererInterface $childRenderer
    ): \Stringable|string|null {
        $alert = $node instanceof BlockQuote ? $this->takeMark($node) : null;

        if (null === $alert) {
            return $this->fallback->render($node, $childRenderer);
        }

        [$type, $title] = $alert;

        if ('see' === $type) {
            $cards = $this->renderSee($node);

            if (null !== $cards) {
                return $cards;
            }

            // No link in it: an aside like any other.
            $type = 'info';
        }

        $body = $childRenderer->renderNodes($node->children());

        if ('chapter' === $type) {
            return new HtmlElement('div', ['class' => 'content--chapter'], [
                '' === $title ? '' : new HtmlElement('p', ['class' => 'content--chapter-title'], htmlspecialchars($title)),
                $body,
            ]);
        }

        if (null !== $this->renderPass) {
            try {
                $function = $this->twig->getFunction('message_'.$type);

                if (null !== $function) {
                    return (string) ($function->getCallable())(
                        $this->twig,
                        ['render_pass' => $this->renderPass],
                        $title,
                        $body,
                        ['html' => true],
                    );
                }
            } catch (Throwable) {
                // Whatever went wrong, the document still carries its aside.
            }
        }

        return new HtmlElement('aside', ['class' => 'message message--'.$type], [
            '' === $title ? '' : new HtmlElement('p', [], new HtmlElement('strong', [], htmlspecialchars($title))),
            $body,
        ]);
    }

    /**
     * What to read next: each link of the quote a card, « Read also » over its
     * words — what the link says, or its address.
     */
    private function renderSee(BlockQuote $quote): ?string
    {
        $cards = [];

        foreach ($quote->iterator() as $child) {
            if (! $child instanceof Link) {
                continue;
            }

            $words = '';

            foreach ($child->iterator() as $inline) {
                if ($inline instanceof Text) {
                    $words .= $inline->getLiteral();
                }
            }

            $cards[] = new HtmlElement('a', ['class' => 'block block--link block--padded block--tone-info content--see', 'href' => $child->getUrl()], [
                new HtmlElement('span', ['class' => 'block--link-description'], htmlspecialchars($this->trans(self::SEE_LABEL))),
                new HtmlElement('span', ['class' => 'block--link-title'], htmlspecialchars(trim($words) ?: $child->getUrl())),
            ]);
        }

        if ([] === $cards) {
            return null;
        }

        return (string) new HtmlElement('div', ['class' => 'content--see-list'], $cards);
    }

    private function trans(string $key): string
    {
        try {
            return $this->twig->getExtension(TranslationExtension::class)->trans($key);
        } catch (Throwable) {
            return $key;
        }
    }

    /**
     * The alert's kind — as a message — and its title, the mark taken off the
     * quote's first line; null for a quote that is no alert.
     *
     * @return array{0: string, 1: string}|null
     */
    private function takeMark(BlockQuote $quote): ?array
    {
        $paragraph = $quote->firstChild();
        $text = $paragraph instanceof Paragraph ? $paragraph->firstChild() : null;

        if (! $text instanceof Text || ! preg_match(self::MARK, $text->getLiteral(), $matches)) {
            return null;
        }

        // The rest of the first line is the title; what follows its line
        // break, the body's first paragraph.
        $next = $text->next();
        $text->detach();

        if ($next instanceof Newline) {
            $next->detach();
        }

        if (null === $paragraph->firstChild()) {
            $paragraph->detach();
        }

        return [self::MESSAGES[strtoupper($matches[1])], trim($matches[2])];
    }
}
