<?php

namespace Wexample\SymfonyDesignSystem\Class\Markdown;

use League\CommonMark\Extension\CommonMark\Node\Block\BlockQuote;
use League\CommonMark\Extension\CommonMark\Renderer\Block\BlockQuoteRenderer;
use League\CommonMark\Node\Block\Paragraph;
use League\CommonMark\Node\Inline\Newline;
use League\CommonMark\Node\Inline\Text;
use League\CommonMark\Node\Node;
use League\CommonMark\Renderer\ChildNodeRendererInterface;
use League\CommonMark\Renderer\NodeRendererInterface;
use League\CommonMark\Util\HtmlElement;
use Throwable;
use Twig\Environment;
use Wexample\SymfonyLoader\Rendering\RenderPass;

/**
 * A quote opening on GitHub's alert — `> [!NOTE] What to keep` — drawn as the
 * design system's message: an aside of the text, in the colour of its kind,
 * the rest of its first line its title, what follows its body.
 *
 * GitHub's kinds alone: an application writing kinds of its own extends the
 * service (DesignSystemMarkdownService) and registers its renderer above this
 * one, which draws whatever it leaves.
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
    ];

    private const string MARK = '/^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*(.*)$/i';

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
        $body = $childRenderer->renderNodes($node->children());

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
