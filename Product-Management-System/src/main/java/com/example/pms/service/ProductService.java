package com.example.pms.service;

import com.example.pms.entity.Product;
import com.example.pms.repository.ProductRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class ProductService {
    private final ProductRepository repository;

    public ProductService(ProductRepository repository) {
        this.repository = repository;
    }

    public Page<Product> findAll(Pageable pageable) {
        return repository.findAll(pageable);
    }

    public Page<Product> findByCategory(String category, Pageable pageable) {
        return repository.findByCategory(category, pageable);
    }

    public Product findById(Long id) {
        return repository.findById(id).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "Product with ID " + id + " was not found"));
    }

    public Product create(Product product) {
        return repository.save(product);
    }

    @Transactional
    public Product update(Long id, Product changes) {
        Product product = findById(id);
        product.setName(changes.getName());
        product.setPrice(changes.getPrice());
        product.setCategory(changes.getCategory());
        product.setQuantity(changes.getQuantity());
        return product;
    }

    @Transactional
    public void delete(Long id) {
        repository.delete(findById(id));
    }
}
